/** The other five worlds: the clock, the race track, the moon, the volcano and the land of sweets. */
import * as THREE from 'three';
import { lerp, mulberry32 } from '../../core/util';
import { cogShape } from '../../three/cog';
import { SoftMaterial } from '../../three/softMaterial';
import { lump } from '../dreamwars/models';
import { CRATERS } from './courses';
import { TAU, V, along, canvas, dark, drift, fillAll, glow, halo, letters, mix, model, outline, pale, pawPrint, pool, shaded, smooth, specks, texture, unlit } from './kit';
import { SIZES } from './physics';
import type { Theme } from './theme';

const PI = Math.PI;
type G = CanvasRenderingContext2D;

/* ================= 6. inside the clock ================= */

const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const gear = (R: number, teeth: number, col: string, thick = 0.16, spokes = 5) =>
  shaded(
    model((b) => {
      b.shape(cogShape(R, { teeth, tooth: 0.3 / R / 2.2, spokes, hole: 0.15 }), thick, { rx: -PI / 2, color: dark(col, 0.15), top: pale(col, 0.25), finish: 'metal', bevel: 0.02 });
      b.cyl(R * 0.13, R * 0.15, thick * 2.2, { y: thick * 0.4, color: dark(col, 0.3), top: pale(col, 0.5), finish: 'metal', seg: 20 });
      b.torus(R * 0.72, 0.035, { y: thick * 0.7, rx: PI / 2, color: pale(col, 0.35), finish: 'metal', seg: 48 });
    }),
  );
function hand(front: number, back: number, col: string, wide: number, tip: 'fish' | 'paw') {
  return shaded(
    model((b) => {
      const q = { color: dark(col, 0.25), top: col, finish: 'gloss' } as const;
      b.capsule(0.1 * wide, front + back - 0.2, { x: (front - back) / 2, rz: PI / 2, sz: 1.15, ...q });
      b.sphere(0.17, { x: -back + 0.05, sy: 0.7, color: '#e9a93a', top: '#ffe08a', finish: 'metal', seg: 18 });
      if (tip === 'fish') {
        b.sphere(0.2, { x: front - 0.28, sx: 1.5, sy: 0.6, color: '#e9a93a', top: '#ffe79a', finish: 'metal', seg: 20 });
        b.cone(0.17, 0.24, { x: front - 0.62, rz: PI / 2, sy: 1, sz: 0.9, color: '#e9a93a', top: '#ffe08a', finish: 'metal', seg: 12 });
      } else {
        b.sphere(0.2, { x: front - 0.24, sy: 0.6, ...q, seg: 20 });
        for (const z of [-0.2, -0.07, 0.07, 0.2]) b.sphere(0.075, { x: front - 0.05 - Math.abs(z) * 0.5, z, sy: 0.7, ...q, seg: 12 });
      }
      b.cyl(0.24, 0.27, 0.2, { color: '#d9952e', top: '#ffe08a', finish: 'metal', seg: 26 });
    }),
  );
}
const clock: Theme = {
  music: 'dr3',
  sky: { top: '#2b1036', horizon: '#8a4a3a', glsl: 'k+=vec3(1.,.6,.25)*pow(max(0.,1.-h*1.4),3.)*.35*smoothstep(.0,.15,h);' },
  light: { key: '#ffdf9e', power: 2.1, from: [-5, 10, 4], up: '#ffe4bd', down: '#7a3a5a', soft: 0.95, fill: '#d88cff', rim: '#ffb867', env: 0.75 },
  ground: {
    y: -0.95,
    colors: ['#45203f', '#6e3546', '#ffb04e', '#2a1230'],
    lamps: [[-3.2, 3.6, 2.2], [3.2, 3.2, 2.2], [-3.3, -3.9, 2.2], [3.4, -1.2, 2], [0, -6.4, 3]],
    from: 9,
    glsl: `vec2 q=p*.62; vec2 f=fract(q)-.5; vec2 i=floor(q); float ch=mod(i.x+i.y,2.); vec3 k=mix(a,b,ch*.75); float e1=max(abs(f.x),abs(f.y)); k*=.72+.28*smoothstep(.5,.46,e1);
float riv=smoothstep(.055,.04,length(abs(f)-.4)); k=mix(k,c*.75,riv); k+=c*smoothstep(.47,.49,e1)*.12;
k=mix(k,e,smoothstep(1.5,.1,land(p-vec2(.6,.5)))*.75); k+=c*lit(p)*.55*(.35+k*2.); return k;`,
  },
  land: {
    edge: 0.16,
    mat: { rough: 0.5, rim: 0.05 },
    paint(g, c) {
      fillAll(g, c, '#b97b3a');
      // planks of brass
      for (let z = -7; z < 7; z += 0.36) {
        g.fillStyle = Math.round(z / 0.36) % 2 ? '#dda454' : '#eeb864';
        g.fillRect(-4, z, 8, 0.345);
        g.fillStyle = 'rgba(255,242,190,.35)';
        g.fillRect(-4, z + 0.02, 8, 0.03);
      }
      for (let z = -7; z < 7; z += 0.72) for (const x of [-0.72, 0.72]) {
        g.fillStyle = '#8f5724';
        g.beginPath();
        g.arc(x, z + 0.17, 0.05, 0, TAU);
        g.fill();
        g.fillStyle = '#ffe6a0';
        g.beginPath();
        g.arc(x - 0.012, z + 0.155, 0.03, 0, TAU);
        g.fill();
      }
      // the face of the clock
      const [cx, cz] = [0, 0.15];
      const disc = (r: number, col: string | CanvasGradient) => {
        g.fillStyle = col;
        g.beginPath();
        g.arc(cx, cz, r, 0, TAU);
        g.fill();
      };
      disc(2.62, '#7a3f22');
      disc(2.52, '#f2c063');
      disc(2.42, '#5c2b4a');
      const en = g.createRadialGradient(cx, cz, 0, cx, cz, 2.35);
      en.addColorStop(0, '#fffdf4');
      en.addColorStop(0.7, '#fdf0d8');
      en.addColorStop(1, '#f3dcba');
      disc(2.36, en);
      disc(1.12, '#f0c77a');
      disc(1.05, '#3f5fae');
      disc(0.98, '#2b4796');
      for (let i = 0; i < 26; i++) {
        g.fillStyle = i % 3 ? '#ffe9a6' : '#ffffff';
        g.beginPath();
        g.arc(cx + Math.cos(i * 2.4) * Math.sqrt(i / 26) * 0.92, cz + Math.sin(i * 2.4) * Math.sqrt(i / 26) * 0.92, 0.018 + (i % 4) * 0.008, 0, TAU);
        g.fill();
      }
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU;
        g.strokeStyle = i % 5 ? '#a0708a' : '#5c2b4a';
        g.lineWidth = i % 5 ? 0.025 : 0.06;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 2.28, cz + Math.sin(a) * 2.28);
        g.lineTo(cx + Math.cos(a) * (i % 5 ? 2.18 : 2.1), cz + Math.sin(a) * (i % 5 ? 2.18 : 2.1));
        g.stroke();
      }
      ROMAN.forEach((r, i) => {
        const a = (i / 12) * TAU - PI / 2;
        letters(g, r, cx + Math.cos(a) * 1.66, cz + Math.sin(a) * 1.66, 0.46, '#4b2140', a + PI / 2, '900 100px Georgia, "Times New Roman", serif');
      });
    },
    side: { out: (t) => 0.24 + (t > 0.25 && t < 0.4 ? 0.05 : 0) - t * 0.06, colors: ['#e3a84d', '#a86a2c', '#6d3a2c', '#3a1a30'], rows: 10, mat: { rough: 0.4, metal: 0.3 } },
  },
  rim: {
    r: 0.15,
    lift: 0.1,
    long: 3.2,
    mat: { rough: 0.25, rim: 0.35, metal: 0.35 },
    paint(g) {
      const k = g.createLinearGradient(0, 0, 128, 0);
      for (const [o, col] of [[0, '#d98f30'], [0.3, '#ffdf94'], [0.55, '#e39a34'], [0.8, '#f7c868'], [1, '#d98f30']] as const) k.addColorStop(o, col);
      g.fillStyle = k;
      g.fillRect(0, 0, 128, 128);
    },
  },
  ball: '#ff3f52',
  flag: '#3f5fe0',
  tee: ['#3a4fae', '#ffe7a4'],
  wall: 0.95,
  dust: '#ffe0a0',
  hero: [0, 2.3, -6.4],
  build(s) {
    const { c } = s;
    s.group.add(halo(c, '#ffb04e', 0.1, 0.9, 0.3));
    // rings and rivets on the brass
    s.group.add(
      shaded(
        model((b) =>
          along(c, 0.56, (x, y, z, a, i) => {
            b.torus(0.155, 0.035, { x, y: y + 0.1, z, ry: a + PI / 2, color: '#8a4a24', top: '#c9803a', finish: 'metal', seg: 16 });
            if (i % 2) b.sphere(0.06, { x, y: y + 0.27, z, sy: 0.6, color: '#b3122a', top: '#ff6a7a', finish: 'gloss', seg: 10 });
          }, 0.14),
        ),
      ),
    );
    // wheels that really work together
    const wheel = (x: number, z: number, y: number, R: number, teeth: number, speed: number, col: string, phase = 0) => {
      const g = s.add(gear(R, teeth, col), x, y, z);
      s.tick((t) => (g.rotation.y = phase + t * speed));
      return g;
    };
    wheel(-3.0, -3.2, -0.5, 1.35, 16, 0.3, '#e0a040');
    wheel(-2.2, -5.3, -0.75, 1.0, 12, -0.4, '#c9703f', 0.1);
    wheel(3.15, 2.9, -0.55, 1.3, 16, -0.3, '#d8903a');
    wheel(1.95, 4.7, -0.8, 0.9, 11, 0.44, '#b8c0d8');
    wheel(-2.55, 3.6, -0.6, 1.15, 14, 0.34, '#c9703f');
    wheel(-3.9, 1.9, -0.8, 0.95, 12, -0.4, '#b8c0d8');
    wheel(3.6, -1.9, -0.75, 0.95, 12, 0.5, '#e0a040');
    for (const [x, z, r] of [[-3, -3.2, 1.4], [-2.2, -5.3, 1], [3.15, 2.9, 1.3], [1.95, 4.7, 0.9], [-2.55, 3.6, 1.2], [-3.9, 1.9, 1], [3.6, -1.9, 0.95]]) s.take(x, z, r);
    // the back of the clock: glowing glass, and the big wheels in front of it
    const back = new THREE.Group();
    const [cv, g] = canvas(512, 512);
    const k = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    k.addColorStop(0, '#fff6d0');
    k.addColorStop(0.7, '#ffd27a');
    k.addColorStop(1, '#f09a48');
    g.fillStyle = k;
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#6a2f3f';
    ROMAN.forEach((r, i) => {
      const a = (i / 12) * TAU - PI / 2;
      // (seen from behind: everything is mirrored)
      g.save();
      g.translate(256 - Math.cos(a) * 196, 256 + Math.sin(a) * 196);
      g.rotate(-a - PI / 2);
      g.scale(-1, 1);
      g.font = '900 62px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(r, 0, 0);
      g.restore();
    });
    const glass = new THREE.Mesh(new THREE.CircleGeometry(2.7, 60), new THREE.MeshBasicMaterial({ map: texture(cv, false), toneMapped: false }));
    back.add(
      glass,
      shaded(
        model((b) => {
          b.torus(2.75, 0.2, { color: '#b87430', top: '#ffd884', finish: 'metal', seg: 70 });
          b.torus(1.55, 0.05, { z: 0.02, color: '#6a2f3f', seg: 50 });
          for (let i = 0; i < 12; i++) b.box(0.05, 1.1, 0.05, { x: Math.cos((i / 12) * TAU) * 2.1, y: Math.sin((i / 12) * TAU) * 2.1, rz: (i / 12) * TAU - PI / 2, z: 0.03, color: '#6a2f3f' });
        }),
      ),
    );
    for (const [x, y, R, n, v, col] of [[-1.05, -0.35, 1.05, 14, 0.5, '#8a4a34'], [0.72, 0.5, 0.85, 12, -0.58, '#a85f34']] as const) {
      const w = gear(R, n, col, 0.14);
      const h = new THREE.Group().add(w);
      h.rotation.x = PI / 2;
      h.position.set(x, y, 0.3);
      back.add(h);
      s.tick((t) => (w.rotation.y = t * v));
    }
    s.add(back, 0, 1.35, -7.3);
    s.add(glow('#ffc870', 6, V(0, 0, 0), 0.3), 0, 2.1, -7.0);
    // the pendulum
    const pend = s.add(
      shaded(
        model((b) => {
          b.cyl(0.035, 0.035, 3.4, { y: -1.7, color: '#c98a35', top: '#ffe08a', finish: 'metal', seg: 10 });
          b.sphere(0.52, { y: -3.5, sz: 0.3, color: '#d9952e', top: '#ffe79a', finish: 'metal', seg: 30 });
          b.sphere(0.34, { y: -3.5, z: 0.09, sz: 0.3, color: '#b3122a', top: '#ff6a7a', finish: 'gloss', seg: 24 });
        }),
      ),
      -3.35,
      3.2,
      -5.9,
    );
    s.tick((t) => (pend.rotation.z = Math.sin(t * 2.2) * 0.2));
    // pipes with steam
    for (const x of [-1, 1])
      s.add(
        shaded(
          model((b) => {
            b.tube([V(x * 5, -0.9, 6), V(x * 4.7, -0.3, 2), V(x * 4.8, -0.4, -2), V(x * 4.5, 0.6, -5.6), V(x * 4.5, 4, -6.4)], 0.17, { color: '#9c4f34', top: '#f0a070', finish: 'metal', seg: 50 });
            b.tube([V(x * 5.5, -0.9, 6), V(x * 5.2, -0.1, 2), V(x * 5.3, -0.2, -2), V(x * 5, 0.9, -5.6), V(x * 5, 4, -6.4)], 0.11, { color: '#a8752c', top: '#ffdc8a', finish: 'metal', seg: 50 });
          }),
        ),
      );
    for (const [x, z] of [[-1.95, 5.35], [3.05, -4.9]]) s.add(glow('#ffb04e', 2, V(0, 0, 0), 0.5), x, 0, z);
    // little cogs and springs on the floor
    s.scatter(9, 0.3, (i) => {
      const o = new THREE.Group();
      if (i % 3 === 2) o.add(shaded(model((b) => b.tube(Array.from({ length: 50 }, (_, n) => V(Math.cos(n * 0.75) * 0.17, n * 0.014, Math.sin(n * 0.75) * 0.17)), 0.03, { color: '#b8c0d8', top: '#ffffff', finish: 'metal', seg: 160 }))));
      else o.add(gear(0.3, 9, ['#e0a040', '#b8c0d8'][i % 2], 0.1, 0));
      return o;
    });
    s.group.add(drift(c, s.time, { n: 90, colors: ['#ffd98a', '#ffb867'], size: 0.1, speed: 0.15, add: true, high: 4, low: -0.8 }));
  },
  seat: () =>
    model((b) => {
      b.shape(cogShape(0.95, { teeth: 14, tooth: 0.14, hole: 0 }), 0.16, { y: -0.2, rx: -PI / 2, color: '#a8651f', top: '#ffd884', finish: 'metal', bevel: 0.03 });
      b.cyl(0.35, 0.45, 0.7, { y: -0.58, color: '#8a4a24', top: '#d9952e', finish: 'metal', seg: 20 });
      b.sphere(0.72, { y: -0.04, sy: 0.13, color: '#3a4fae', top: '#7f9bff', finish: 'fabric', seg: 30 });
    }),
  mover: (m, i) => {
    if (m.kind !== 'spin') return new THREE.Group();
    return i ? hand(m.half, m.tail ?? 0.3, '#3f5fe0', 1.25, 'paw') : hand(m.half, m.tail ?? 0.5, '#b3122a', 1, 'fish');
  },
};

/* ================= 7. the race track ================= */

function racer(col: string, no: string) {
  const g = new THREE.Group();
  g.add(
    shaded(
      model((b) => {
        const k = { color: dark(col, 0.2), top: pale(col, 0.12), finish: 'gloss' } as const;
        b.box(0.5, 0.2, 1.5, { y: 0.2, ...k, r: 0.09, seg: 3 });
        b.cone(0.22, 0.75, { y: 0.19, z: 1.0, rx: PI / 2, sy: 1, sz: 0.5, ...k, seg: 18 });
        b.box(0.95, 0.05, 0.22, { y: 0.14, z: 1.25, color: '#ffffff', r: 0.02, finish: 'gloss' });
        b.box(0.85, 0.05, 0.28, { y: 0.56, z: -0.82, ...k, r: 0.02 });
        for (const x of [-0.4, 0.4]) b.box(0.04, 0.32, 0.3, { x, y: 0.44, z: -0.82, color: '#ffffff', r: 0.01 });
        b.sphere(0.19, { y: 0.36, z: -0.05, color: '#ffffff', top: '#ffffff', finish: 'gloss', seg: 20 });
        b.sphere(0.13, { y: 0.38, z: 0.07, sy: 0.6, color: '#20204a', finish: 'gloss', seg: 16 });
        for (const x of [-1, 1]) b.cone(0.06, 0.12, { x: x * 0.1, y: 0.55, z: -0.07, rz: -x * 0.2, color: '#ffffff', finish: 'gloss', seg: 8 });
        for (const x of [-0.42, 0.42]) for (const z of [-0.55, 0.62]) {
          b.cyl(0.21, 0.21, 0.2, { x, y: 0.21, z, rz: PI / 2, color: '#1d1b2c', top: '#3c3a55', seg: 22 });
          b.cyl(0.1, 0.1, 0.22, { x, y: 0.21, z, rz: PI / 2, color: '#ffd34d', finish: 'metal', seg: 14 });
        }
      }),
    ),
  );
  const [cv, q] = canvas(64, 64);
  q.fillStyle = '#fff';
  q.beginPath();
  q.arc(32, 32, 30, 0, TAU);
  q.fill();
  letters(q, no, 32, 35, 46, '#20204a');
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), new THREE.MeshBasicMaterial({ map: texture(cv, false), transparent: true }));
  plate.rotation.x = -PI / 2;
  plate.position.set(0, 0.305, 0.47);
  g.add(plate);
  return g;
}
function grandstand(w: number, rnd: () => number) {
  const g = new THREE.Group();
  const heads = ['#1d1828', '#f2a050', '#ffffff', '#9aa0b8', '#e8c39a', '#6a4a3a'];
  const shirts = ['#ff3f5f', '#3fa0ff', '#ffd23d', '#4fd08a', '#b56bff', '#ff8a3c'];
  g.add(
    shaded(
      model((b) => {
        for (let r = 0; r < 4; r++) b.box(w, 0.36, 0.62, { y: 0.3 + r * 0.36, z: -r * 0.56, color: r % 2 ? '#3f6fd8' : '#e8edf8', top: r % 2 ? '#6f9bff' : '#ffffff', r: 0.02 });
        for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1]) b.cyl(0.05, 0.06, 2.6, { x, y: 1.7, z: -2.0, color: '#c8d0e6', finish: 'metal', seg: 10 });
        for (let i = 0; i < Math.round(w / 0.5); i++) b.box(0.505, 0.07, 2.5, { x: -w / 2 + 0.25 + i * 0.5, y: 3.0, z: -1.15, rx: 0.14, color: i % 2 ? '#ffffff' : '#ff3f5f', r: 0.01, finish: 'satin' });
      }),
    ),
  );
  // full of cats
  const rows = [0, 1].map((k) =>
    model((b) => {
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < Math.floor(w / 0.4); i++) {
          if ((i + r) % 2 !== k || rnd() < 0.08) continue;
          const x = -w / 2 + 0.25 + i * 0.4 + (rnd() - 0.5) * 0.06;
          const y = 0.62 + r * 0.36;
          const z = -r * 0.56 + 0.05;
          const h = heads[Math.floor(rnd() * 6)];
          b.sphere(0.13, { x, y: y - 0.05, z, sy: 1.1, color: shirts[Math.floor(rnd() * 6)], finish: 'satin', seg: 8 });
          b.sphere(0.125, { x, y: y + 0.17, z, color: h, top: pale(h, 0.25), finish: 'satin', seg: 9 });
          for (const e of [-1, 1]) b.cone(0.045, 0.1, { x: x + e * 0.07, y: y + 0.29, z, rz: -e * 0.2, color: h, seg: 6 });
        }
    }),
  );
  g.add(...rows);
  return { g, rows };
}
const kerbs = (g: G) => {
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#f0233f';
  g.fillRect(0, 0, 64, 128);
  g.fillStyle = 'rgba(0,0,40,.14)';
  g.fillRect(0, 0, 3, 128);
  g.fillRect(63, 0, 3, 128);
};
const race: Theme = {
  music: 'dr0',
  sky: { top: '#2b8cf0', horizon: '#dff4ff', glsl: 'float cl=smoothstep(.52,.8,fbm(s*vec2(1.2,2.5)+t*.02)); k=mix(k,vec3(1.),cl*.8*smoothstep(.02,.2,h));' },
  light: { key: '#fff3d8', power: 2.5, from: [-5.5, 10, 4], up: '#e8f6ff', down: '#8fc46a', soft: 1.3, fill: '#b9dcff', rim: '#fff2d0', env: 0.45 },
  ground: {
    y: -0.16,
    colors: ['#63c846', '#4cb23c', '#f3d79a', '#f4f6ff'],
    glsl: `float st=step(.5,fract((p.x+p.y)*.42)); vec3 k=mix(a,b,st); k*=.93+.14*noise(p*9.); k+=.05*noise(vec2(p.x*40.,p.y*9.));
float sand=smoothstep(.06,.0,length((p-vec2(-.2,-5.35))*vec2(.5,1.3))-.9+noise(p*1.5)*.12); k=mix(k,c*(.93+.1*noise(p*16.)),sand);
float way=smoothstep(.04,.0,abs(abs(p.x)-4.35)-.55); k=mix(k,vec3(.36,.37,.46),way); k=mix(k,e,smoothstep(.02,.0,abs(abs(abs(p.x)-4.35)-.48)-.025));
k=mix(k,e,smoothstep(.03,.015,abs(d-.42))*.9); k*=1.-.35*smoothstep(.55,.1,land(p-vec2(.16,.14))); return k;`,
  },
  land: {
    edge: 0.06,
    paint(g, c) {
      const rnd = mulberry32(8);
      fillAll(g, c, '#5b6079');
      specks(g, c, rnd, 5200, ['#666c87', '#50556c', '#747a96'], 0.008, 0.02);
      const lane = (w: number, col: string, off = 0, dash: number[] = []) => {
        g.strokeStyle = col;
        g.lineWidth = w;
        g.setLineDash(dash);
        g.beginPath();
        g.moveTo(-1.95 + off, 4.4);
        g.lineTo(-1.95 + off, -1.8);
        g.arc(0, -1.8, 1.95 - off, PI, TAU);
        g.lineTo(1.95 - off, 3.6);
        g.stroke();
        g.setLineDash([]);
      };
      // rubber on the racing line
      for (const o of [-0.34, -0.16, 0.2, 0.36]) lane(0.1, 'rgba(28,26,48,.3)', o);
      outline(g, c, -0.1);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 0.06;
      g.stroke();
      lane(0.06, '#ffffff', 0, [0.34, 0.3]);
      // skid marks in the bend
      for (const r of [1.5, 1.72, 2.2, 2.42]) {
        g.strokeStyle = 'rgba(20,18,38,.42)';
        g.lineWidth = 0.075;
        g.beginPath();
        g.arc(0.1, -1.8, r, PI * 1.08, PI * 1.62);
        g.stroke();
      }
      // the start grid
      for (let i = 0; i < 2; i++) for (let k = 0; k < 10; k++) {
        g.fillStyle = (i + k) % 2 ? '#ffffff' : '#20203c';
        g.fillRect(-2.93 + k * 0.196, 3.2 + i * 0.196, 0.196, 0.196);
      }
      for (const [x, z] of [[-2.4, 4.35], [-1.5, 4.6]]) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 0.05;
        g.beginPath();
        g.moveTo(x - 0.24, z + 0.35);
        g.lineTo(x - 0.24, z);
        g.lineTo(x + 0.24, z);
        g.lineTo(x + 0.24, z + 0.35);
        g.stroke();
      }
      // and the finish
      for (let i = 0; i < 2; i++) for (let k = 0; k < 10; k++) {
        g.fillStyle = (i + k) % 2 ? '#ffd23d' : '#20203c';
        g.fillRect(0.97 + k * 0.196, 2.1 + i * 0.196, 0.196, 0.196);
      }
      letters(g, 'FINISH', 1.95, 1.75, 0.42, '#ffd23d');
      pawPrint(g, 1.95, 0.2, 0.9, 'rgba(255,255,255,.9)');
    },
    side: { out: (t) => 0.3 + t * 0.08, colors: ['#ffffff', '#c8d0e6'], rows: 2 },
  },
  rim: { r: 0.17, lift: 0.03, long: 0.62, flat: 0.75, paint: kerbs, mat: { rough: 0.35 } },
  ball: '#ffd21f',
  flag: '#20203c',
  basket: ['#20203c', '#ffffff', '#ff3f5f'],
  tee: ['#ff3f5f', '#ffffff'],
  wall: 0.75,
  dust: '#dfe3f4',
  hero: [0, 2.1, -7.6],
  build(s) {
    const { rnd, c } = s;
    const st = grandstand(6.4, rnd);
    s.add(st.g, 0, -0.16, -7.1);
    for (const k of [-1, 1]) {
      const q = grandstand(4.2, rnd);
      s.add(q.g, k * 6.6, -0.16, -3.2, -k * 1.25);
      s.tick((t) => q.rows.forEach((r, i) => (r.position.y = Math.max(0, Math.sin(t * 7 + i * PI + k)) * 0.07)));
    }
    s.tick((t) => st.rows.forEach((r, i) => (r.position.y = Math.max(0, Math.sin(t * 7 + i * PI)) * 0.07)));
    s.take(0, -7.2, 3);
    // tyres around the bend
    s.group.add(
      shaded(
        model((b) => {
          const cols = ['#23213a', '#f4f6ff', '#23213a', '#ff3f5f'];
          for (let i = 0; i < 15; i++) {
            const a = PI + ((i + 0.5) / 15) * PI;
            for (let k = 0; k < 3; k++) b.torus(0.17, 0.085, { x: Math.cos(a) * 3.6, y: -0.06 + k * 0.17, z: -1.8 + Math.sin(a) * 3.6, rx: PI / 2, color: cols[(i + (k === 1 ? 1 : 0)) % 4], top: pale(cols[(i + (k === 1 ? 1 : 0)) % 4], 0.15), finish: 'satin', seg: 16 });
          }
        }),
      ),
    );
    // the gate over the start
    s.add(
      shaded(
        model((b) => {
          for (const x of [-1.24, 1.24]) b.cyl(0.07, 0.09, 1.7, { x, y: 0.7, color: '#ff3f5f', top: '#ff8a9a', finish: 'gloss', seg: 14 });
          for (let i = 0; i < 2; i++) for (let k = 0; k < 12; k++) b.box(0.212, 0.19, 0.1, { x: -1.166 + k * 0.212, y: 1.5 + i * 0.19, color: (i + k) % 2 ? '#ffffff' : '#20203c', r: 0.005, finish: 'gloss' });
        }),
      ),
      -1.95,
      -0.1,
      3.3,
    );
    const lights = [0, 1, 2].map((i) => {
      const m = unlit(model((b) => b.sphere(0.075, { color: ['#ff3a4a', '#ffc23d', '#4dff7a'][i], top: '#ffffff', seg: 12 })));
      s.add(m, -2.25 + i * 0.3, 1.22, 3.37);
      return m;
    });
    s.tick((t) => lights.forEach((m, i) => m.scale.setScalar(Math.floor(t * 1.6) % 3 === i ? 1.35 : 0.6)));
    s.add(racer('#ff3f5f', '7'), 4.35, -0.13, 1.6, PI);
    s.add(racer('#3fa0ff', '3'), -4.35, -0.13, -1.0);
    // one that never stops
    const r = s.add(racer('#ffb52e', '1'));
    s.tick((t) => {
      const u = (t * 0.17) % 1;
      r.position.set(4.35, -0.13, 9 - u * 22);
      r.rotation.y = PI;
    });
    // bunting
    const flags = s.add(
      shaded(
        model((b) => {
          const q = new THREE.Shape();
          q.moveTo(-0.13, 0);
          q.lineTo(0.13, 0);
          q.lineTo(0, -0.28);
          q.closePath();
          for (const x of [-3.15, 3.15]) b.cyl(0.05, 0.06, 2.6, { x, y: 1.2, z: -5.3, color: '#ffffff', finish: 'gloss', seg: 10 });
          for (let i = 0; i <= 17; i++) {
            const u = i / 17;
            b.shape(q, 0.015, { x: lerp(-3.1, 3.1, u), y: 2.45 - Math.sin(u * PI) * 0.65, z: -5.3, color: ['#ff3f5f', '#ffd23d', '#3fa0ff', '#4fd08a'][i % 4], bevel: 0 });
          }
        }),
      ),
    );
    void flags;
    const [gv, gg] = canvas(256, 256);
    pawPrint(gg, 128, 128, 200, '#b8f07c');
    const mown = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: texture(gv, false), transparent: true, opacity: 0.55, depthWrite: false }));
    mown.rotation.x = -PI / 2;
    mown.rotation.z = -0.15;
    mown.renderOrder = 1;
    s.add(mown, 0.1, -0.145, 6.7);
    s.take(0.1, 6.7, 1.6);
    for (const [x, z] of [[-3.25, 4.9], [3.3, 4.6], [-3.3, 1.0], [3.3, -0.2]]) {
      s.take(x, z, 0.3);
      s.add(
        shaded(
          model((b) => {
            b.cone(0.17, 0.5, { y: 0.27, color: '#ff6a1f', top: '#ffa050', finish: 'satin', seg: 18 });
            b.cyl(0.095, 0.125, 0.11, { y: 0.27, color: '#ffffff', finish: 'satin', seg: 18 });
            b.box(0.4, 0.05, 0.4, { y: 0.02, color: '#ff6a1f', r: 0.02 });
          }),
        ),
        x, -0.16, z,
      );
    }
    s.scatter(8, 0.34, (i) =>
      shaded(
        model((b) => {
          b.cyl(0.05, 0.07, 0.35, { y: 0.17, color: '#8a5a3a', seg: 8 });
          b.sphere(0.34, { y: 0.6, color: '#2f9a48', top: '#8fe070', finish: 'fabric', seg: 14 });
          b.sphere(0.24, { x: 0.18, y: 0.85, color: '#379f4c', top: '#a0ea7c', finish: 'fabric', seg: 12 });
          void i;
        }),
      ), { far: 2.6 },
    );
    s.group.add(drift(c, s.time, { n: 60, colors: ['#ff3f5f', '#ffd23d', '#3fa0ff', '#ffffff', '#4fd08a'], size: 0.08, speed: -0.5, sway: 0.7, high: 5, low: 0, soft: false }));
  },
  seat: () =>
    model((b) => {
      // the podium
      b.box(0.98, 0.5, 0.9, { y: -0.08, color: '#c98a1f', top: '#ffdf6a', r: 0.05, finish: 'gloss' });
      b.sphere(0.5, { y: 0.17, sy: 0.1, color: '#ff3f5f', top: '#ff8a9a', finish: 'fabric', seg: 24 });
      b.box(0.36, 0.3, 0.9, { x: -0.64, y: -0.1, color: '#9aa6c4', top: '#f0f4ff', r: 0.04, finish: 'gloss' });
      b.box(0.36, 0.22, 0.9, { x: 0.64, y: -0.12, color: '#a8683a', top: '#f0a870', r: 0.04, finish: 'gloss' });
      b.box(0.07, 0.24, 0.03, { y: -0.06, z: 0.46, color: '#8a4a10', r: 0.005 });
      b.box(0.17, 0.05, 0.03, { y: -0.17, z: 0.46, color: '#8a4a10', r: 0.005 });
    }),
  ribbon(g) {
    g.fillStyle = '#1f6fff';
    g.fillRect(0, 0, 128, 128);
    for (const [o, col] of [[0, '#7fe4ff'], [64, '#ffffff']] as const) {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, 56 + o);
      g.lineTo(64, 12 + o);
      g.lineTo(128, 56 + o);
      g.lineTo(128, 84 + o);
      g.lineTo(64, 40 + o);
      g.lineTo(0, 84 + o);
      g.fill();
    }
    g.fillStyle = '#0c2f8a';
    g.fillRect(0, 0, 7, 128);
    g.fillRect(121, 0, 7, 128);
  },
};

/* ================= 8. the moon ================= */

const PORTAL = ['#ff8a2b', '#2fb4ff'];
function swirl(col: string) {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, a: { value: new THREE.Color(col) } },
    vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; uniform vec3 a; varying vec2 vU; void main(){ float r=length(vU); float an=atan(vU.y,vU.x); float s=sin(an*3.+8.*pow(r,.6)+t*5.); vec3 k=mix(a*.18,a*1.15,smoothstep(-.2,.9,s)*smoothstep(.0,.75,r)); k=mix(k,vec3(1.),smoothstep(.72,1.,r)*.75+smoothstep(.16,.0,r)*.9); gl_FragColor=vec4(k,smoothstep(1.,.97,r));
#include <colorspace_fragment>
}`,
  });
  return m;
}
const moon: Theme = {
  music: 'dj5',
  sky: { top: '#090624', horizon: '#2a1562', glsl: 'vec2 q=s*40.; k+=step(.993,hash(floor(q)))*smoothstep(.5,.1,length(fract(q)-.5)); k+=vec3(.55,.2,.7)*smoothstep(.45,.85,fbm(s*1.4))*.45;' },
  light: { key: '#fff2e0', power: 2.5, from: [-6.5, 8.5, 2.5], up: '#8f8ce8', down: '#5a3a9c', soft: 0.95, fill: '#5f8cff', rim: '#c79bff', env: 0.34 },
  ground: {
    y: -7,
    colors: ['#0a0628', '#3b1a86', '#c0408f', '#2f7fd8'],
    from: 24,
    glsl: `vec2 q=p*.14; float n=fbm(q+fbm(q*1.6+t*.01)*.9); float n2=fbm(q*1.3+5.+t*.006); vec3 k=a; k=mix(k,b,smoothstep(.3,.72,n)); k=mix(k,c,smoothstep(.52,.85,n*n2*2.1)*.85); k=mix(k,e,smoothstep(.56,.8,n2)*.5);
for(int i=0;i<3;i++){ vec2 g=p*(1.1+float(i)*1.15)+float(i)*17.; vec2 id=floor(g); float h=hash(id); vec2 o=hash2(id)*.7+.15; float r=length(fract(g)-o); float big=step(.965,h); k+=step(.74,h)*smoothstep(.1+big*.06,.0,r)*(.55+.45*sin(t*(1.+h*2.)+h*60.))*mix(vec3(1.),mix(vec3(1.,.8,.6),vec3(.7,.85,1.),fract(h*17.)),.6); }
return k;`,
  },
  land: {
    edge: 0.2,
    paint(g, c) {
      const rnd = mulberry32(17);
      fillAll(g, c, '#cdc8ea');
      for (let i = 0; i < 90; i++) {
        const x = lerp(c.box.x0, c.box.x1, rnd());
        const z = lerp(c.box.z0, c.box.z1, rnd());
        const r = 0.3 + rnd() * 0.8;
        const k = g.createRadialGradient(x, z, 0, x, z, r);
        const col = rnd() > 0.5 ? '255,255,255' : '148,136,206';
        k.addColorStop(0, `rgba(${col},.3)`);
        k.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = k;
        g.fillRect(x - r, z - r, r * 2, r * 2);
      }
      specks(g, c, rnd, 2600, ['#b6aede', '#e8e4fb', '#a79fd2'], 0.008, 0.028);
      const crater = (x: number, z: number, r: number, deep: number) => {
        // its rim, the shadow on the left and the light on the right
        g.fillStyle = `rgba(255,255,255,${0.5 * deep})`;
        g.beginPath();
        g.arc(x, z, r * 1.1, 0, TAU);
        g.fill();
        const k = g.createLinearGradient(x - r, z - r * 0.4, x + r, z + r * 0.4);
        k.addColorStop(0, '#7468b0');
        k.addColorStop(0.55, '#a89fd4');
        k.addColorStop(1, '#d6d0f0');
        g.fillStyle = k;
        g.beginPath();
        g.arc(x, z, r, 0, TAU);
        g.fill();
      };
      for (const [[x, z], r] of CRATERS) {
        crater(x, z, r * 0.84, 1);
        g.fillStyle = 'rgba(255,255,255,.12)';
        g.beginPath();
        g.arc(x + r * 0.1, z + r * 0.05, r * 0.42, 0, TAU);
        g.fill();
      }
      for (let i = 0; i < 46; i++) {
        const x = lerp(c.box.x0, c.box.x1, rnd());
        const z = lerp(c.box.z0, c.box.z1, rnd());
        const r = 0.05 + rnd() ** 2 * 0.17;
        if (CRATERS.some(([[a, b], q]) => Math.hypot(a - x, b - z) < q + r)) continue;
        crater(x, z, r, 0.8);
      }
      // the first cat on the moon
      for (let i = 0; i < 6; i++) pawPrint(g, 0.75 - i * 0.13 + (i % 2 ? 0.14 : -0.08), 4.75 - i * 0.24, 0.14, 'rgba(96,84,156,.75)', -0.4);
    },
    side: {
      out: (t, p) => 0.2 - smooth(t, 0.15, 1) * 1.05 + Math.sin(p.x * 4.3 + t * 8) * Math.sin(p.z * 3.9 + t * 5) * 0.14 * Math.min(1, t * 2.4),
      colors: ['#ddd8f6', '#a89fd6', '#7d70bb', '#5b4c9c', '#3f3180', '#5f3fa8'],
      rows: 12,
    },
  },
  rim: {
    r: 0.1,
    lift: 0.16,
    long: 1.7,
    unlit: true,
    paint(g) {
      const k = g.createLinearGradient(0, 0, 128, 0);
      for (const [o, col] of [[0, '#59f0ff'], [0.5, '#b98cff'], [1, '#59f0ff']] as const) k.addColorStop(o, col);
      g.fillStyle = k;
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = 'rgba(255,255,255,.6)';
      g.fillRect(0, 24, 128, 18);
    },
  },
  ball: '#ff4f9a',
  flag: '#ff8a2b',
  basket: ['#5a4fc0', '#d8d4ff', '#ff8a5c'],
  tee: ['#6a4fe0', '#ffffff'],
  wall: 0.8,
  dust: '#e8e4ff',
  hero: [0.2, 1.8, -6.2],
  build(s) {
    const { c, rnd } = s;
    s.group.add(halo(c, '#6fe8ff', 0.45, 0.4, 0.36, 0.05));
    // posts for the rail
    s.group.add(
      shaded(
        model((b) =>
          along(c, 0.62, (x, y, z) => {
            b.cyl(0.045, 0.07, 0.2, { x, y: y + 0.05, z, color: '#5f58a8', top: '#e8ecff', finish: 'metal', seg: 10 });
            b.sphere(0.115, { x, y: y + 0.16, z, sy: 0.7, color: '#8f8ad0', top: '#ffffff', finish: 'metal', seg: 12 });
          }, 0.12),
        ),
      ),
    );
    // a planet with rings
    const planet = new THREE.Group();
    const [cv, g] = canvas(256, 256);
    const cols = ['#ffb36a', '#ff8f6a', '#ffd08a', '#f0708a', '#ffc27a', '#e85f92', '#ffe0a8', '#ff9a78'];
    for (let y = 0; y < 256; y++) {
      const u = y / 32 + Math.sin(y * 0.11) * 0.35;
      g.fillStyle = mix(cols[Math.floor(u + 8) % 8], cols[(Math.floor(u + 8) + 1) % 8], smooth(u - Math.floor(u), 0.5, 1));
      g.fillRect(0, y, 256, 1);
    }
    g.fillStyle = '#ffe9c8';
    g.beginPath();
    g.ellipse(120, 150, 26, 13, 0, 0, TAU);
    g.fill();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(2, 48, 32), new SoftMaterial({ map: texture(cv), rough: 0.9, rim: 0.5 }));
    const [rv, rg] = canvas(256, 8);
    for (let x = 0; x < 256; x++) {
      const a = Math.max(0, Math.sin(x * 0.09) * 0.3 + 0.55) * smooth(x, 0, 20) * (1 - smooth(x, 225, 256)) * (x > 120 && x < 138 ? 0.1 : 1);
      rg.fillStyle = `rgba(255,${200 + Math.round(Math.sin(x * 0.2) * 30)},${190},${a})`;
      rg.fillRect(x, 0, 1, 8);
    }
    const rings = new THREE.RingGeometry(2.5, 4.1, 90, 1);
    const p = rings.attributes.position;
    const uv = rings.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - 2.5) / 1.6, 0.5);
    const ring = new THREE.Mesh(rings, new THREE.MeshBasicMaterial({ map: texture(rv, false), transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -PI / 2 + 0.14;
    planet.add(ball, ring);
    planet.rotation.set(0.42, 0, 0.32);
    s.add(planet, -2.9, -1.1, -9.3, 0, 0.95);
    planet.rotation.set(0.42, 0, 0.32);
    s.tick((t) => (ball.rotation.y = t * 0.12));
    s.add(glow('#ff9a8a', 9.5, V(0, 0, 0), 0.24), -2.9, -1.3, -10.5);
    // the earth, small and far
    const earth = s.add(
      shaded(
        model((b) => {
          b.sphere(0.72, { color: '#2f7fe8', top: '#6fc0ff', finish: 'gloss', seg: 30 });
          b.within(0.72, [0, 0, 0], (m) => { for (const [x, y, z, r] of [[0.3, 0.5, 0.75, 0.42], [-0.5, 0.1, 0.8, 0.34], [0.4, -0.4, 0.8, 0.3], [-0.2, 0.85, 0.4, 0.3]]) m.sphere(r, { x: x * 0.72, y: y * 0.72, z: z * 0.72, color: '#3fb85f', top: '#a0f080', finish: 'satin', seg: 14 }); });
        }),
        false,
      ),
      2.75, -1.5, 0.15,
    );
    s.tick((t) => (earth.rotation.y = t * 0.2));
    s.add(glow('#5fb0ff', 2.6, V(0, 0, 0), 0.45), 2.75, -1.6, 0.05);
    // the rocket
    const rocket = s.add(
      shaded(
        model((b) => {
          b.lathe([[0.001, 1.75], [0.16, 1.5], [0.32, 1.1], [0.37, 0.65], [0.33, 0.25], [0.24, 0]], { color: '#dfe4f6', top: '#ffffff', finish: 'gloss', seg: 30 });
          b.lathe([[0.001, 1.78], [0.165, 1.5], [0.27, 1.25]], { color: '#e0233f', top: '#ff6a7a', finish: 'gloss', seg: 30 });
          b.torus(0.15, 0.045, { y: 0.85, z: 0.34, color: '#ffc23d', finish: 'metal', seg: 20 });
          b.sphere(0.14, { y: 0.85, z: 0.33, sz: 0.4, color: '#2f9fe8', top: '#a8ecff', finish: 'gloss', seg: 16 });
          for (let i = 0; i < 3; i++) b.within(1, [0, 0, 0], (m) => m.box(0.06, 0.6, 0.36, { y: 0.06, z: 0.4, rx: -0.45, color: '#e0233f', top: '#ff6a7a', r: 0.03, finish: 'gloss' }), (i / 3) * TAU);
          b.cyl(0.2, 0.25, 0.14, { y: -0.05, color: '#6f6aa8', finish: 'metal', seg: 20 });
        }),
      ),
    );
    const flame = unlit(model((b) => { b.cone(0.17, 0.7, { y: -0.45, rx: PI, color: '#ff9a2b', seg: 14 }); b.cone(0.09, 0.45, { y: -0.33, rx: PI, color: '#fff3b0', seg: 12 }); }));
    rocket.add(flame, glow('#ff9a2b', 1.5, V(0, -0.5, 0), 0.7));
    s.tick((t) => {
      const a = t * 0.3;
      rocket.position.set(-2.75 + Math.sin(a * 2) * 0.12, -0.2 + Math.sin(t * 0.9) * 0.16, 0.2 + Math.sin(a) * 0.5);
      rocket.rotation.set(-0.35, t * 0.2, -0.3 + Math.sin(t * 0.7) * 0.1);
      flame.scale.set(1, 0.85 + Math.sin(t * 31) * 0.2, 1);
    });
    // rocks that float about
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + rnd() * 0.3;
      const r = 0.14 + rnd() * 0.24;
      const o = new THREE.Mesh(lump(40 + i, 0.5, 2), new SoftMaterial({ color: ['#a89fd6', '#8f7fca', '#c8b8e8'][i % 3], rough: 0.95, rim: 0.25 }));
      o.castShadow = true;
      const [x, y, z] = [Math.cos(a) * (3.1 + rnd()), -1.9 + rnd() * 1.5, -0.4 + Math.sin(a) * (5.9 + rnd())];
      s.add(o, x, y, z, 0, r);
      s.tick((t) => { o.rotation.set(t * 0.2 + i, t * 0.15, i); o.position.y = y + Math.sin(t * 0.5 + i) * 0.13; });
    }
    // the flag of Dudley
    s.add(
      shaded(model((b) => {
        b.cyl(0.02, 0.02, 1.0, { y: 0.5, color: '#e8ecff', finish: 'metal', seg: 8 });
        b.box(0.5, 0.32, 0.02, { x: 0.26, y: 0.82, color: '#ffd23d', r: 0.01 });
        b.sphere(0.07, { x: 0.26, y: 0.79, z: 0.015, sz: 0.2, color: '#1d1828', seg: 12 });
        for (const k of [-0.08, 0, 0.08]) b.sphere(0.033, { x: 0.26 + k, y: 0.89 - Math.abs(k) * 0.25, z: 0.015, sz: 0.3, color: '#1d1828', seg: 8 });
      })),
      -2.35, c.height(-2.35, 4.1), 4.15, 0.2, 0.9,
    );
    s.group.add(drift(c, s.time, { n: 110, colors: ['#ffffff', '#bcd8ff', '#ffd0f0'], size: 0.09, speed: 0.07, add: true, high: 3, low: -3, sway: 0.6 }));
  },
  seat: () => {
    const g = new THREE.Group();
    g.add(
      model((b) => {
        b.sphere(0.95, { y: -0.16, sy: 0.24, color: '#7a78c8', top: '#f0f2ff', finish: 'metal', seg: 40 });
        b.sphere(0.6, { y: -0.28, sy: 0.42, color: '#5a4fc0', top: '#8f8ae0', finish: 'metal', seg: 30 });
        b.cyl(0.66, 0.7, 0.08, { y: 0.0, color: '#ff5f9a', top: '#ff9ac4', finish: 'fabric', seg: 32 });
      }),
      unlit(model((b) => { for (let i = 0; i < 12; i++) b.sphere(0.07, { x: Math.cos((i / 12) * TAU) * 0.87, y: -0.14, z: Math.sin((i / 12) * TAU) * 0.87, color: ['#ffe14d', '#5ff0ff', '#ff7ad0'][i % 3], seg: 10 }); })),
      glow('#6fe8ff', 2.4, V(0, -0.7, 0), 0.6),
    );
    return g;
  },
  spool: (r, i) => {
    const o = new THREE.Mesh(lump(9 + i, 0.3, 3), new SoftMaterial({ color: '#9d90d2', rough: 0.95, rim: 0.28 }));
    o.scale.set(r * 1.08, r * 1.25, r * 1.08);
    o.position.y = r * 0.6;
    o.castShadow = o.receiveShadow = true;
    const g = new THREE.Group().add(o);
    g.add(unlit(model((b) => { for (const [a, k, h] of [[0.4, 1, 0.34], [1.3, 0.9, 0.24], [3.4, 1, 0.28]]) b.cone(r * 0.24, h, { x: Math.cos(a) * r * k, y: r * 0.9, z: Math.sin(a) * r * k, rz: -Math.cos(a) * 0.6, rx: Math.sin(a) * 0.6, color: i ? '#ff7ad8' : '#4fe9ff', top: '#ffffff', seg: 6 }); })));
    return g;
  },
  portal(i, s) {
    const col = PORTAL[i % 2];
    const R = SIZES.thimble;
    const mat = swirl(col);
    s.tick((t) => (mat.uniforms.t.value = t));
    const a = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 40), mat);
    disc.rotation.x = -PI / 2;
    disc.position.y = -0.05;
    a.add(disc, unlit(model((b) => b.torus(R + 0.02, 0.055, { y: 0.03, rx: PI / 2, color: col, top: pale(col, 0.6), seg: 40 }))), pool(col, 2.1, 0, 0.05, 0, 0.6));
    const o = new THREE.Group();
    const up = new THREE.Mesh(new THREE.CircleGeometry(0.43, 40), mat);
    up.rotation.y = PI / 2;
    up.position.set(-0.05, 0.42, 0);
    o.add(
      up,
      unlit(model((b) => b.torus(0.45, 0.06, { x: -0.05, y: 0.42, ry: PI / 2, color: col, top: pale(col, 0.6), seg: 40 }))),
      shaded(model((b) => b.box(0.3, 0.12, 0.6, { x: -0.06, y: 0.02, color: '#5f58a8', top: '#c8c4f0', r: 0.04, finish: 'metal' }))),
      pool(col, 2, 0.35, 0.05, 0, 0.55),
    );
    return { in: a, out: o };
  },
};

/* ================= 9. the volcano ================= */

const lava: Theme = {
  music: 'dw4',
  sky: { top: '#2a0a38', horizon: '#ff7a3a', glsl: 'float sm=fbm(s*vec2(.9,1.6)-vec2(0.,t*.05)); k=mix(k,vec3(.18,.05,.16),smoothstep(.4,.75,sm)*.75*smoothstep(.05,.3,h)); k+=vec3(1.,.35,.1)*pow(max(0.,1.-h*1.6),4.)*.5*smoothstep(.0,.15,h);' },
  light: { key: '#ffd0a0', power: 1.75, from: [-5, 10, 3.5], up: '#c9a0d8', down: '#ff5a1f', soft: 1.35, fill: '#ff7a4a', rim: '#ff9a4a', env: 0.34 },
  ground: {
    y: -0.72,
    colors: ['#ff5a0a', '#ffc53a', '#3a1226', '#8a1a12'],
    from: 11,
    glsl: `vec2 w=p+vec2(fbm(p*.5+t*.07),fbm(p*.5+9.-t*.06))*1.3; vec2 v=cells(w*.72,t*.12); float cr=v.y-v.x; float heat=.5+.5*sin(t*.8+noise(p*.6)*8.);
float pl=smoothstep(.09,.24,cr)*smoothstep(-.35,.5,d+noise(p*1.3+t*.1)*.7-.15); vec3 hot=mix(a,b,smoothstep(.1,.0,cr)*.7+fbm(w*1.6-t*.16)*.55+heat*.12);
vec3 crust=c*(.6+.75*noise(p*7.)*noise(p*2.))+e*smoothstep(.42,.2,cr)*.9; vec3 k=mix(hot*1.12,crust,pl); k+=vec3(.5,.14,.0)*smoothstep(.7,.0,d)*.5; return k;`,
  },
  land: {
    edge: 0.16,
    paint(g, c) {
      const rnd = mulberry32(23);
      fillAll(g, c, '#6d5577');
      // slabs of basalt
      for (let i = 0; i < 620; i++) {
        const x = lerp(c.box.x0, c.box.x1, rnd());
        const z = lerp(c.box.z0, c.box.z1, rnd());
        const r = 0.13 + rnd() * 0.17;
        g.fillStyle = ['#7c6488', '#8a7094', '#705a7e', '#957aa0'][i % 4];
        g.strokeStyle = 'rgba(52,32,66,.55)';
        g.lineWidth = 0.03;
        g.beginPath();
        for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(k * 1.047 + i) * r * (0.85 + rnd() * 0.25), z + Math.sin(k * 1.047 + i) * r * (0.85 + rnd() * 0.25));
        g.closePath();
        g.fill();
        g.stroke();
      }
      // ash, lighter up the mountain, so you can see that it goes up
      const k = g.createRadialGradient(0, -1.5, 0.7, 0, -1.5, 2.5);
      k.addColorStop(0, 'rgba(255,206,160,.72)');
      k.addColorStop(0.45, 'rgba(226,160,150,.42)');
      k.addColorStop(1, 'rgba(200,140,160,0)');
      g.fillStyle = k;
      g.fillRect(-3, -5, 6, 7);
      cracks(g, false);
    },
    lit: (g) => {
      cracks(g, true);
      const k = g.createRadialGradient(0, -1.5, 0.1, 0, -1.5, 0.95);
      k.addColorStop(0, 'rgba(255,120,30,.75)');
      k.addColorStop(1, 'rgba(255,80,10,0)');
      g.fillStyle = k;
      g.fillRect(-1, -2.5, 2, 2);
    },
    litStrength: 1.15,
    side: { out: (t, p) => 0.24 + t * 0.34 + Math.sin(p.x * 6 + p.z * 5) * 0.06, colors: ['#7a5f84', '#4a3152', '#5a1f22', '#ff6a1a'], rows: 8 },
  },
  rim: { r: 0.2, lift: 0.07, color: '#5d4868', wob: (i) => 0.85 + 0.22 * Math.sin(i * 0.9) + 0.13 * Math.sin(i * 2.3), mat: { rough: 0.95, rim: 0.3 } },
  ball: '#3fe0ff',
  flag: '#ffb52e',
  basket: ['#8a4a24', '#ffb060', '#ff5a3c'],
  tee: ['#1fa08a', '#ffe9a6'],
  wall: 0.45,
  dust: '#ffb98a',
  hero: [0, 2.4, -6.6],
  build(s) {
    const { c, rnd } = s;
    // stones along the edge, some of them glow
    s.group.add(
      shaded(
        model((b) =>
          along(c, 0.34, (x, y, z, _a, i) => {
            const k = 0.13 + rnd() * 0.1;
            b.add(lump(60 + (i % 9), 0.5, 1), { x, y: y + 0.13 + rnd() * 0.05, z, sx: k, sy: k * 1.1, sz: k, ry: rnd() * 6, color: ['#5f4a6a', '#735a7c', '#4f3c5c'][i % 3], top: ['#9a7ea4', '#b494b8', '#86708f'][i % 3], finish: 'matte' });
          }, 0.17),
        ),
      ),
      halo(c, '#ff6a1a', 0.5, 0.7, 0.42),
    );
    // torches
    for (const [x, z] of [[-1.62, 3.9], [1.62, 3.9], [-1.62, 2.35], [1.62, 2.35], [-3.2, -0.6], [3.25, -2.0], [-2.3, -4.3]]) {
      s.take(x, z, 0.3);
      const g = new THREE.Group();
      g.add(
        shaded(
          model((b) => {
            b.cyl(0.06, 0.08, 1.35, { y: 0.1, color: '#7a4a2a', top: '#c98a50', seg: 10 });
            for (let i = 0; i < 4; i++) b.torus(0.09, 0.022, { y: 0.45 + i * 0.1, rx: PI / 2, color: '#e9c07a', seg: 14 });
            b.cyl(0.16, 0.08, 0.2, { y: 0.84, color: '#5a3320', top: '#8f5a34', seg: 12 });
          }),
        ),
      );
      const f = unlit(model((b) => { b.cone(0.13, 0.42, { y: 0.2, color: '#ff7a1a', top: '#ffb03a', seg: 12 }); b.sphere(0.12, { y: 0.03, color: '#ff8a1f', seg: 12 }); b.cone(0.07, 0.26, { y: 0.14, color: '#fff2a0', seg: 10 }); }));
      f.position.y = 0.96;
      const l = glow('#ff9a3a', 1.7, V(0, 1.1, 0), 0.7);
      g.add(f, l);
      s.add(g, x, -0.6, z);
      const p = rnd() * 9;
      s.tick((t) => {
        f.scale.set(1 + Math.sin(t * 13 + p) * 0.08, 1 + Math.sin(t * 17 + p) * 0.16, 1);
        f.rotation.z = Math.sin(t * 7 + p) * 0.1;
        l.scale.setScalar(1.7 + Math.sin(t * 11 + p) * 0.14);
      });
    }
    // the big brother in the distance
    const big = new THREE.Group();
    const geo = new THREE.LatheGeometry([[3.9, 0], [2.7, 1.1], [1.75, 2.4], [1.15, 3.5], [0.95, 3.9], [0.7, 3.7]].map(([r, y]) => new THREE.Vector2(r, y)), 40, 0);
    const q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const a = Math.atan2(q.getZ(i), q.getX(i));
      const w = 1 + Math.sin(a * 7) * 0.06 + Math.sin(a * 13 + q.getY(i)) * 0.04;
      q.setX(i, q.getX(i) * w);
      q.setZ(i, q.getZ(i) * w);
    }
    geo.computeVertexNormals();
    const [cv, g] = canvas(512, 256);
    g.fillStyle = '#4a2f54';
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 500; i++) { g.fillStyle = ['#543660', '#3f2748', '#63426c'][i % 3]; g.fillRect(rnd() * 512, rnd() * 256, 14 + rnd() * 20, 4 + rnd() * 5); }
    const streams = (e: G) => {
      for (const [x, w, l] of [[250, 15, 200], [285, 9, 130], [215, 11, 150], [330, 12, 180], [180, 7, 100]]) {
        for (const [k, col] of [[2.1, 'rgba(255,70,10,.45)'], [1, '#ff6a14'], [0.45, '#ffd84a']] as const) {
          e.strokeStyle = col;
          e.lineCap = 'round';
          e.lineWidth = w * k;
          e.beginPath();
          for (let y = 0; y < l; y += 8) e.lineTo(x + Math.sin(y * 0.045 + x) * 12, y);
          e.stroke();
        }
      }
    };
    streams(g);
    const [ev, eg] = canvas(512, 256);
    eg.fillStyle = '#000';
    eg.fillRect(0, 0, 512, 256);
    streams(eg);
    const cone = new THREE.Mesh(geo, new SoftMaterial({ map: texture(cv), emissiveMap: texture(ev), emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1, side: THREE.DoubleSide, rough: 0.95, rim: 0.2 }));
    cone.rotation.y = PI;
    big.add(cone);
    s.add(big, -1.1, -0.95, -7.5, 0, 0.56);
    const fire = s.add(glow('#ff8a2a', 3, V(0, 0, 0), 0.9), -1.1, 1.35, -7.3);
    s.tick((t) => fire.scale.setScalar(2.8 + Math.sin(t * 3) * 0.3 + Math.sin(t * 7.3) * 0.15));
    s.take(-1.1, -7.3, 2.2);
    const smoke = Array.from({ length: 7 }, () => s.add(model((b) => b.sphere(0.8, { color: '#4a2f4e', top: '#8a6080', finish: 'satin', seg: 14 }))));
    s.tick((t) => smoke.forEach((m, i) => { const u = (t * 0.07 + i / 7) % 1; m.position.set(-1.1 + Math.sin(i * 2 + u * 3) * 0.7 * u + u * 1.5, 1.4 + u * 4, -7.7); m.scale.setScalar(Math.sin(Math.min(1, u * 1.2) * PI) * (0.4 + u * 1.2) + 0.01); }));
    // bubbles in the lava
    const bub = Array.from({ length: 9 }, (_, i) => {
      const a = i * 2.4;
      return s.add(unlit(model((b) => b.sphere(0.2, { color: '#ff7a14', top: '#ffdc5a', seg: 14 }))), Math.cos(a) * 3.5 * (0.8 + (i % 3) * 0.14), -0.75, -0.3 + Math.sin(a) * 5);
    });
    s.tick((t) => bub.forEach((m, i) => { const u = (t * 0.45 + i * 0.37) % 1; m.scale.setScalar(u < 0.85 ? Math.sin((u / 0.85) * PI * 0.5) * (0.6 + (i % 3) * 0.3) : 0.001); }));
    // rocks with plants that love the heat
    s.scatter(9, 0.42, (i) =>
      shaded(
        model((b) => {
          b.add(lump(80 + i, 0.4, 2), { y: 0.1, sx: 0.42, sy: 0.3, sz: 0.4, color: '#4f3c5c', top: '#8f7498', finish: 'matte' });
          for (let k = 0; k < 7; k++) b.cone(0.055, 0.5, { x: Math.cos(k * 0.9) * 0.13, y: 0.5, z: Math.sin(k * 0.9) * 0.13, rz: -Math.cos(k * 0.9) * 0.6, rx: Math.sin(k * 0.9) * 0.6, color: i % 2 ? '#1f8a5a' : '#c83f8a', top: i % 2 ? '#7fe08a' : '#ff9ad0', seg: 7 });
        }),
      ), { gap: 0.55, far: 2.4, y: -0.62 },
    );
    s.group.add(
      drift(c, s.time, { n: 170, colors: ['#ffd24a', '#ff8a2a', '#ff5a1a'], size: 0.11, speed: 0.95, sway: 0.5, add: true, high: 5, low: -0.7 }),
    );
  },
  seat: () =>
    model((b) => {
      // a throne of stone with a leaf on it
      b.add(lump(5, 0.22, 3), { y: -0.5, sx: 1.0, sy: 0.52, sz: 0.95, color: '#4f3c5c', top: '#a58aae', finish: 'matte' });
      for (let i = 0; i < 9; i++) b.sphere(0.5, { x: Math.cos((i / 9) * TAU) * 0.42, y: -0.01, z: Math.sin((i / 9) * TAU) * 0.42, ry: -(i / 9) * TAU, sx: 1.05, sy: 0.07, sz: 0.42, color: '#1f8a4a', top: '#8fe070', finish: 'satin', seg: 12 });
      b.sphere(0.5, { y: 0.02, sy: 0.1, color: '#d8324a', top: '#ff7a7a', finish: 'fabric', seg: 24 });
    }),
  spool: (r, i) => {
    // little stone heads, with a cat's ears
    const g = new THREE.Group();
    g.add(
      shaded(
        model((b) => {
          const q = { color: '#6a5470', top: '#b89ab8', finish: 'matte' } as const;
          b.box(r * 1.7, 0.62, r * 1.7, { y: 0.3, ...q, r: 0.09, seg: 2 });
          b.box(r * 1.9, 0.12, r * 1.9, { y: 0.5, ...q, r: 0.04 });
          for (const k of [-1, 1]) b.cone(r * 0.42, 0.24, { x: k * r * 0.5, y: 0.7, rz: -k * 0.15, ...q, seg: 4 });
          b.box(r * 0.3, 0.16, 0.08, { y: 0.34, z: r * 0.88, ...q, r: 0.03 });
        }),
      ),
      unlit(model((b) => { for (const k of [-1, 1]) b.box(r * 0.42, 0.07, 0.03, { x: k * r * 0.42, y: 0.4, z: r * 0.86, rz: k * 0.15, color: '#ffb02a', top: '#ffe88a', r: 0.01 }); b.box(r * 0.9, 0.05, 0.03, { y: 0.17, z: r * 0.86, color: '#ff7a1a', top: '#ffb02a', r: 0.01 }); })),
    );
    void i;
    return g;
  },
};
function cracks(g: G, bright: boolean) {
  const rnd = mulberry32(77);
  const draw = (w: number, col: string, a: number) => {
    const r = mulberry32(77);
    g.globalAlpha = a;
    g.strokeStyle = col;
    g.lineCap = g.lineJoin = 'round';
    // they run down from the crater
    for (let i = 0; i < 9; i++) {
      let an = (i / 9) * TAU + 0.2;
      let x = Math.cos(an) * 0.98;
      let z = -1.5 + Math.sin(an) * 0.98;
      for (let k = 0; k < 9; k++) {
        g.lineWidth = w * (1 - k / 11) * 0.085;
        g.beginPath();
        g.moveTo(x, z);
        an += (r() - 0.5) * 0.9;
        an = lerp(an, (i / 9) * TAU + 0.2, 0.3);
        x += Math.cos(an) * 0.19;
        z += Math.sin(an) * 0.19;
        g.lineTo(x, z);
        g.stroke();
      }
    }
    // and a few on the way up
    for (let i = 0; i < 6; i++) {
      let x = (i % 2 ? 1 : -1) * 1.15;
      let z = 4.9 - i * 0.62;
      for (let k = 0; k < 5; k++) {
        g.lineWidth = w * (1 - k / 6) * 0.07;
        g.beginPath();
        g.moveTo(x, z);
        x += (i % 2 ? -1 : 1) * 0.15;
        z += (r() - 0.5) * 0.25;
        g.lineTo(x, z);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  };
  void rnd;
  if (bright) {
    draw(3.6, '#ff4a0a', 0.3);
    draw(1, '#ff8a1f', 1);
  } else {
    draw(2.2, '#3a1c38', 0.8);
    draw(1, '#ffb23a', 1);
  }
}

/* ================= 10. the land of sweets ================= */

const SWEET = ['#ff4f86', '#ffb52e', '#3fc8e8', '#9a6bff', '#4fd08a', '#ff8a5c'];
function lollipop(col: string, h: number, r: number) {
  const g = new THREE.Group();
  const [cv, q] = canvas(192, 192);
  q.fillStyle = '#fff6fb';
  q.fillRect(0, 0, 192, 192);
  q.translate(96, 96);
  for (let i = 0; i < 6; i++) {
    q.fillStyle = col;
    q.beginPath();
    q.moveTo(0, 0);
    for (let k = 0; k <= 20; k++) { const u = k / 20; const a = (i / 6) * TAU + u * 2.4; q.lineTo(Math.cos(a) * u * 100, Math.sin(a) * u * 100); }
    for (let k = 20; k >= 0; k--) { const u = k / 20; const a = (i / 6) * TAU + 0.55 + u * 2.4; q.lineTo(Math.cos(a) * u * 100, Math.sin(a) * u * 100); }
    q.fill();
  }
  const map = texture(cv, false);
  const disc = new THREE.Group();
  const geo = new THREE.SphereGeometry(r, 36, 22);
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + (p.getX(i) / r) * 0.5, 0.5 + (p.getY(i) / r) * 0.5);
  geo.scale(1, 1, 0.32);
  geo.computeVertexNormals();
  disc.add(new THREE.Mesh(geo, new SoftMaterial({ map, rough: 0.2, rim: 0.3 })));
  disc.position.y = h;
  disc.rotation.x = -0.35;
  g.add(model((b) => b.cyl(0.05, 0.05, h, { y: h / 2, color: '#f6e6ee', top: '#ffffff', finish: 'gloss', seg: 12 })), disc);
  return shaded(g);
}
const cane = (h: number) =>
  model((b) => {
    const pts = Array.from({ length: 26 }, (_, i) => {
      const u = i / 25;
      if (u < 0.62) return V(0, (u / 0.62) * h, 0);
      const a = ((u - 0.62) / 0.38) * PI * 1.05;
      return V(0.24 - Math.cos(a) * 0.24, h + Math.sin(a) * 0.24, 0);
    });
    for (let i = 0; i + 1 < pts.length; i++) b.tube([pts[i], pts[i].clone().lerp(pts[i + 1], 0.5), pts[i + 1]], 0.08, { color: i % 2 ? '#ffffff' : '#f0233f', finish: 'gloss', seg: 3 });
  });
function castle() {
  const g = new THREE.Group();
  g.add(
    shaded(
      model((b) => {
        const tower = (x: number, z: number, r: number, h: number, col: string, roof: string) => {
          b.cyl(r, r * 1.06, h, { x, y: h / 2, z, color: dark(col, 0.12), top: pale(col, 0.25), finish: 'satin', seg: 26 });
          for (let i = 0; i < 11; i++) b.sphere(r * 0.25, { x: x + Math.cos(i * 0.571) * r, y: h - 0.02 - (i % 2) * 0.1, z: z + Math.sin(i * 0.571) * r, sy: 1.3, color: '#ffffff', finish: 'gloss', seg: 10 });
          b.cone(r * 1.3, r * 2.5, { x, y: h + r * 1.22, z, color: dark(roof, 0.1), top: pale(roof, 0.25), finish: 'gloss', seg: 26 });
          for (let i = 0; i < 12; i++) { const u = (i % 4) / 4; b.sphere(r * 0.1, { x: x + Math.cos(i * 1.9) * r * 1.3 * (1 - u) * 0.98, y: h + 0.1 + r * 2.5 * u, z: z + Math.sin(i * 1.9) * r * 1.3 * (1 - u) * 0.98, color: SWEET[i % 6], finish: 'gloss', seg: 8 }); }
          b.sphere(r * 0.32, { x, y: h + r * 2.55, z, color: '#f0233f', top: '#ff8a9a', finish: 'gloss', seg: 14 });
        };
        b.box(3.0, 1.5, 1.2, { y: 0.75, color: '#f0a050', top: '#ffd596', r: 0.08, finish: 'satin' });
        for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) b.box(0.03, 1.4, 0.02, { x: -1.2 + i * 0.6, y: 0.75, z: 0.605, color: '#d98a3c' });
        for (let i = 0; i < 3; i++) b.box(2.9, 0.03, 0.02, { y: 0.35 + i * 0.4, z: 0.605, color: '#d98a3c' });
        for (let i = 0; i < 9; i++) b.sphere(0.22, { x: -1.4 + i * 0.35, y: 1.5, z: 0.4, sy: 0.9, color: '#fff0f6', top: '#ffffff', finish: 'gloss', seg: 12 });
        b.cyl(0.42, 0.42, 0.1, { y: 0.55, z: 0.6, rx: PI / 2, color: '#7a3f22', top: '#a8683a', finish: 'gloss', seg: 26 });
        b.box(0.84, 0.55, 0.1, { y: 0.27, z: 0.6, color: '#7a3f22', r: 0.01, finish: 'gloss' });
        b.sphere(0.06, { x: 0.22, y: 0.45, z: 0.68, color: '#ffd23d', finish: 'metal', seg: 10 });
        tower(-1.55, 0.1, 0.55, 2.0, '#ff9ac4', '#9a6bff');
        tower(1.55, 0.1, 0.55, 2.0, '#9fe0f5', '#ff4f86');
        tower(0, -0.5, 0.66, 2.75, '#fff0b8', '#3fc8e8');
      }),
    ),
    unlit(model((b) => { for (const [x, y, z] of [[-1.55, 1.2, 0.66], [1.55, 1.2, 0.66], [0, 2.15, 0.18]]) { b.cyl(0.13, 0.13, 0.03, { x, y: y + 0.1, z, rx: PI / 2, color: '#ffd76a', seg: 18 }); b.box(0.26, 0.2, 0.03, { x, y, z, color: '#ffd76a', r: 0.01 }); } })),
  );
  return g;
}
const candy: Theme = {
  music: 'dr1',
  sky: { top: '#ff9ad2', horizon: '#ffdcee', glsl: 'float cl=smoothstep(.45,.75,fbm(s*vec2(1.1,2.2)+t*.02)); k=mix(k,mix(vec3(1.),vec3(1.,.75,.9),h),cl*.9*smoothstep(.02,.2,h));' },
  light: { key: '#fff0dc', power: 2.35, from: [-5.5, 10, 4], up: '#fff0fa', down: '#ffb0d0', soft: 1.35, fill: '#c9b8ff', rim: '#ffd0e6', env: 0.6 },
  ground: {
    y: -1.2,
    colors: ['#ff9cc8', '#ffc4de', '#ffffff', '#f2679f'],
    from: 11,
    glsl: `vec2 w=p+vec2(sin(p.y*.8+t*.35),cos(p.x*.7+t*.3))*.45; float n=fbm(w*.45+t*.03); float r=sin(n*26.+t*.5); vec3 k=mix(a,b,smoothstep(-.3,.7,r)); k=mix(k,e,smoothstep(-.55,-.98,r)*.45); k=mix(k,c,smoothstep(.9,1.,r)*.75);
float f=d-.45-noise(p*2.2+t*.25)*.25-.08*sin(t*1.1); k=mix(k,c,smoothstep(.07,.0,abs(f))*.9); k*=1.-.17*smoothstep(1.1,.1,land(p-vec2(.6,.55)));
vec2 g=p*3.1; vec2 id=floor(g); vec2 o=hash2(id)*.6+.2; float h=hash(id+3.); float a2=h*6.28; vec2 q=fract(g)-o; q=mat2(cos(a2),-sin(a2),sin(a2),cos(a2))*q; float sp=smoothstep(.05,.03,length(max(abs(q)-vec2(.13,.0),0.))); vec3 sc=h<.25?vec3(1.,.82,.25):h<.5?vec3(.3,.8,1.):h<.75?vec3(1.):vec3(.65,.45,1.); k=mix(k,sc,sp*step(.55,hash(id+9.))*smoothstep(.7,1.1,d)*.9); return k;`,
  },
  land: {
    edge: 0.14,
    mat: { rough: 0.6 },
    paint(g, c) {
      const rnd = mulberry32(5);
      fillAll(g, c, '#ffe3b0');
      // a waffle...
      g.save();
      g.rotate(PI / 4);
      for (let j = -22; j < 22; j++)
        for (let i = -22; i < 22; i++) {
          const [x, y] = [i * 0.44, j * 0.44];
          g.fillStyle = '#f4bd70';
          g.beginPath();
          g.roundRect(x + 0.05, y + 0.05, 0.34, 0.34, 0.06);
          g.fill();
          g.fillStyle = '#ffd596';
          g.beginPath();
          g.roundRect(x + 0.085, y + 0.085, 0.29, 0.29, 0.05);
          g.fill();
        }
      g.restore();
      // ...with pink icing that runs to the edge
      g.fillStyle = '#ffc2dc';
      outline(g, c, 0.1);
      const wob = (x: number, z: number) => Math.sin(x * 4.1 + z * 2.3) * 0.11 + Math.sin(z * 5.2 - x * 1.7) * 0.09;
      g.beginPath();
      for (const l of c.loops) {
        l.forEach((p, i) => { const k = 0.42 + wob(p.x, p.z); if (i) g.lineTo(p.x + p.nx * k, p.z + p.nz * k); else g.moveTo(p.x + p.nx * k, p.z + p.nz * k); });
        g.closePath();
      }
      g.fillStyle = '#ffd3e6';
      g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 0.06;
      g.stroke();
      // sprinkles
      for (let i = 0; i < 420; i++) {
        const x = lerp(c.box.x0, c.box.x1, rnd());
        const z = lerp(c.box.z0, c.box.z1, rnd());
        if (c.field(x, z) > -0.55) continue;
        const a = rnd() * PI;
        g.strokeStyle = [...SWEET, '#ffffff'][i % 7];
        g.lineWidth = 0.045;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x, z);
        g.lineTo(x + Math.cos(a) * 0.085, z + Math.sin(a) * 0.085);
        g.stroke();
      }
    },
    side: {
      // icing that drips over chocolate
      out: (t, p) => 0.24 + Math.max(0, 0.11 - Math.max(0, t - 0.3 - Math.sin(p.x * 5.3 + p.z * 4.1) * 0.13) * 0.8) - t * 0.02,
      colors: ['#ffd3e6', '#ff9cc8', '#f4bd70', '#a8622f', '#8a4a24', '#a8622f'],
      rows: 11,
      mat: { rough: 0.4 },
    },
  },
  rim: {
    r: 0.16,
    lift: 0.12,
    long: 0.58,
    mat: { rough: 0.2, rim: 0.25 },
    paint(g) {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 128, 128);
      for (const o of [-128, 0, 128]) {
        g.fillStyle = '#f5274f';
        g.beginPath();
        g.moveTo(o, 128);
        g.lineTo(o + 50, 128);
        g.lineTo(o + 178, 0);
        g.lineTo(o + 128, 0);
        g.fill();
        g.fillStyle = '#ff9cc0';
        g.beginPath();
        g.moveTo(o + 76, 128);
        g.lineTo(o + 90, 128);
        g.lineTo(o + 218, 0);
        g.lineTo(o + 204, 0);
        g.fill();
      }
    },
  },
  ball: '#8a4fff',
  flag: '#ff4f86',
  basket: ['#c98a4a', '#ffe0a8', '#ff4f86'],
  tee: ['#3fc8e8', '#ffffff'],
  wall: 0.85,
  dust: '#fff0f8',
  hero: [0.7, 2.6, -8.0],
  build(s) {
    const { c, rnd } = s;
    s.add(castle(), 0.95, -1.3, -7.75, -0.08, 0.92);
    s.take(0.95, -7.75, 2.2);
    // trees of sugar
    let k = 0;
    for (const [x, z, h, r] of [[-3.25, -2.4, 2.1, 0.55], [3.35, -2.1, 2.0, 0.5], [-3.3, 3.4, 1.9, 0.5], [0.55, 4.4, 1.55, 0.46], [3.2, 3.6, 2.0, 0.52], [-0.55, -0.55, 1.5, 0.4]]) {
      s.take(x, z, 0.5);
      const o = s.add(lollipop(SWEET[k % 6], h, r), x, -1.2, z, (rnd() - 0.5) * 0.6);
      const p = k++;
      s.tick((t) => (o.rotation.z = Math.sin(t * 0.9 + p) * 0.035));
    }
    for (const [x, z, a] of [[1.35, 4.9, 0.4], [-2.75, 0.1, 2.6], [3.3, 0.5, 0.3], [-3.2, -4.9, 2.8]]) {
      s.take(x, z, 0.35);
      s.add(shaded(cane(1.5)), x, -1.2, z, a);
    }
    // cupcakes, macarons and drops
    s.scatter(15, 0.38, (i) =>
      shaded(
        model((b) => {
          const col = SWEET[i % 6];
          if (i % 3 === 0) {
            b.cyl(0.3, 0.21, 0.34, { y: 0.17, color: dark(col, 0.15), top: pale(col, 0.2), finish: 'satin', seg: 14 });
            for (const [y, r] of [[0.38, 0.31], [0.52, 0.24], [0.65, 0.15]]) b.sphere(r, { y, sy: 0.55, color: '#ffe3ef', top: '#ffffff', finish: 'gloss', seg: 18 });
            b.sphere(0.09, { y: 0.79, color: '#f0233f', top: '#ff8a9a', finish: 'gloss', seg: 12 });
          } else if (i % 3 === 1) {
            for (const y of [0.1, 0.27]) b.sphere(0.32, { y, sy: 0.3, color: dark(col, 0.05), top: pale(col, 0.35), finish: 'satin', seg: 20 });
            b.cyl(0.29, 0.29, 0.08, { y: 0.19, color: '#fff3e0', finish: 'satin', seg: 20 });
          } else {
            b.sphere(0.27, { y: 0.1, sy: 1.25, color: dark(col, 0.05), top: pale(col, 0.35), finish: 'gloss', seg: 18 });
            for (let n = 0; n < 14; n++) b.sphere(0.018, { x: Math.cos(n * 2.4) * 0.27 * Math.cos(n * 0.09), y: 0.12 + n * 0.022, z: Math.sin(n * 2.4) * 0.27 * Math.cos(n * 0.09), color: '#ffffff', seg: 5 });
          }
        }),
      ), { gap: 0.4, far: 2.4, y: -1.15 },
    );
    // clouds of candy floss
    s.group.add(shaded(model((b) => { for (const [x, z, col] of [[-5.2, -7.5, '#ffb8dc'], [6, -7.4, '#c8b8ff'], [-6, -2, '#b8ecff'], [6.3, -1, '#ffd0e6']] as const) for (let i = 0; i < 8; i++) b.sphere(0.75 + rnd() * 0.5, { x: x + (rnd() - 0.5) * 2.4, y: -0.4 + rnd() * 1.1, z: z + (rnd() - 0.5) * 1.4, color: col, top: '#ffffff', finish: 'satin', seg: 14 }); })));
    s.group.add(drift(c, s.time, { n: 90, colors: ['#ffffff', '#ffd23d', '#8fe8ff', '#ff9ac4'], size: 0.1, speed: -0.25, sway: 0.5, high: 5, low: -1, soft: false }));
  },
  seat: () =>
    model((b) => {
      // a cupcake
      for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; b.cyl(0.13, 0.1, 0.78, { x: Math.cos(a) * 0.68, y: -0.72, z: Math.sin(a) * 0.68, color: i % 2 ? '#ffffff' : '#3fc8e8', finish: 'satin', seg: 8 }); }
      b.cyl(0.72, 0.58, 0.78, { y: -0.72, color: '#3fc8e8', finish: 'satin', seg: 28 });
      b.sphere(0.9, { y: -0.3, sy: 0.3, color: '#ff8fc0', top: '#ffc4de', finish: 'gloss', seg: 32 });
      for (let i = 0; i < 12; i++) b.sphere(0.2, { x: Math.cos((i / 12) * TAU) * 0.74, y: -0.22, z: Math.sin((i / 12) * TAU) * 0.74, sy: 0.8, color: '#ffb0d4', top: '#ffe0ee', finish: 'gloss', seg: 12 });
      b.sphere(0.72, { y: -0.08, sy: 0.16, color: '#fff0f6', top: '#ffffff', finish: 'gloss', seg: 30 });
    }),
  button: (r, i) =>
    shaded(
      model((b) => {
        const col = ['#ff4f86', '#4fd08a'][i % 2];
        b.sphere(r * 1.02, { y: 0.06, sy: 1.25, theta: [0, PI / 2], color: dark(col, 0.08), top: pale(col, 0.35), finish: 'gloss', seg: 30 });
        for (let n = 0; n < 34; n++) { const u = n / 34; const a = n * 2.4; const q = Math.sqrt(1 - u * u); b.sphere(0.02, { x: Math.cos(a) * r * 1.02 * q, y: 0.06 + u * r * 1.27, z: Math.sin(a) * r * 1.02 * q, color: '#ffffff', seg: 5 }); }
        b.torus(r * 1.02, 0.05, { y: 0.05, rx: PI / 2, color: '#ffffff', finish: 'gloss', seg: 32 });
      }),
    ),
  mover(m) {
    // a swiss roll that really rolls
    const half = m.kind === 'roll' ? m.half : 0.5;
    const R = (m.kind === 'roll' ? m.r : 0) || SIZES.reel;
    const g = new THREE.Group();
    g.name = 'spin';
    const [cv, q] = canvas(128, 128);
    q.fillStyle = '#ffdf9a';
    q.fillRect(0, 0, 128, 128);
    for (const [w, col] of [[15, '#fff6ee'], [7, '#f0346a']] as const) {
      q.strokeStyle = col;
      q.lineWidth = w;
      q.beginPath();
      for (let a = 0; a < TAU * 2.6; a += 0.1) q.lineTo(64 + Math.cos(a) * a * 3.6, 64 + Math.sin(a) * a * 3.6);
      q.stroke();
    }
    const end = new SoftMaterial({ map: texture(cv, false), rough: 0.7 });
    for (const k of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(R * 0.98, 28), end);
      d.rotation.y = (k * PI) / 2;
      d.position.x = k * (half + 0.085);
      g.add(d);
    }
    const [sv, e] = canvas(128, 128);
    for (let i = 0; i < 8; i++) {
      e.fillStyle = i % 2 ? '#ffc4de' : '#ff6a9f';
      e.fillRect(0, i * 16, 128, 16);
    }
    for (let i = 0; i < 40; i++) {
      e.fillStyle = SWEET[i % 6];
      e.fillRect((i * 37) % 124, (i * 53) % 124, 7, 3);
    }
    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, half * 2 + 0.17, 32, 1, true), new SoftMaterial({ map: texture(sv), rough: 0.6, rim: 0.15 }));
    body.rotation.z = PI / 2;
    g.add(body);
    return shaded(g);
  },
  ribbon(g) {
    const cols = ['#ff4f86', '#ffb52e', '#b8f06a', '#5fe0f0', '#b98cff'];
    cols.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect((i * 128) / 5, 0, 26, 128);
    });
    // sour sugar on it
    for (let i = 0; i < 150; i++) {
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.fillRect((i * 47) % 126, (i * 71) % 126, 2.2, 2.2);
    }
    g.strokeStyle = '#ffffff';
    g.lineWidth = 18;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(32, 92);
    g.lineTo(64, 52);
    g.lineTo(96, 92);
    g.stroke();
  },
};

export const THEMES_B: Theme[] = [clock, race, moon, lava, candy];
