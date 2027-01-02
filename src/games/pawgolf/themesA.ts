/** The first five worlds: the beach, London, the snow, the pinball machine and the sky. */
import * as THREE from 'three';
import { lerp, mulberry32 } from '../../core/util';
import type { ModelBuilder } from '../../three/builder';
import { buildTower } from '../../scenes/benTower';
import { TAU, V, along, canvas, dark, drift, fillAll, glow, halo, letters, mix, model, outline, pale, pawPrint, pool, shaded, smooth, specks, texture, unlit } from './kit';
import type { Course } from './physics';
import type { Site, Theme } from './theme';

const PI = Math.PI;
type B = ModelBuilder;

/* ================= 1. the beach ================= */

export function palm(rnd: () => number, h = 2.6) {
  const g = new THREE.Group();
  const lean = 0.5 + rnd() * 0.5;
  g.add(
    shaded(
      model((b) => {
        for (let i = 0; i < 11; i++) {
          const u = i / 10;
          b.cyl(lerp(0.15, 0.1, u), lerp(0.19, 0.125, u), h / 9.4, { x: lean * u * u, y: u * h, rz: -lean * u * 0.55, color: i % 2 ? '#a8713f' : '#8f5c33', top: '#dba66a', finish: 'satin', seg: 12 });
        }
        for (const [x, z] of [[0.14, 0.08], [-0.1, 0.13], [0, -0.14]]) b.sphere(0.115, { x: lean + x, y: h - 0.1, z, color: '#6d3f22', top: '#a8683a', finish: 'satin', seg: 12 });
      }),
    ),
  );
  const crown = new THREE.Group();
  crown.position.set(lean, h + 0.05, 0);
  crown.add(
    shaded(
      model((b) => {
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * TAU + 0.2;
          const L = 1.25 + (k % 3) * 0.16;
          for (let i = 0; i < 8; i++) {
            const u = i / 7;
            const d = u * L;
            const y = Math.sin(u * 2.3) * 0.34 - u * u * 0.62;
            const w = 0.34 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.13));
            b.sphere(0.5, { x: Math.cos(a) * d, y, z: Math.sin(a) * d, ry: -a, rz: -u * 1.0 + 0.3, sx: 0.34, sy: 0.075, sz: w * 1.15, color: k % 2 ? '#1f9a55' : '#2fb45f', top: k % 2 ? '#7be06f' : '#a2f07a', finish: 'satin', seg: 9 });
          }
        }
      }),
    ),
  );
  g.add(crown);
  return { g, crown };
}
function parasol(a: string, b2: string) {
  return model((b) => {
    b.cyl(0.035, 0.04, 1.7, { y: 0.85, color: '#e9e2d6', top: '#ffffff', finish: 'gloss', seg: 10 });
    for (let i = 0; i < 10; i++) b.sphere(0.92, { y: 1.22, sy: 0.62, phi: [(i / 10) * TAU, TAU / 10], theta: [0, 1.25], color: i % 2 ? b2 : a, top: pale(i % 2 ? b2 : a, 0.3), finish: 'satin', seg: 30 });
    b.sphere(0.07, { y: 1.82, color: '#ffd34d', finish: 'gloss', seg: 10 });
  });
}
function crab() {
  const g = new THREE.Group();
  g.add(
    model((b) => {
      b.sphere(0.27, { y: 0.02, sx: 1.25, sy: 0.72, color: '#e8392f', top: '#ff8a66', finish: 'gloss', seg: 22 });
      for (const s of [-1, 1]) {
        b.cyl(0.022, 0.026, 0.16, { x: s * 0.1, y: 0.23, z: 0.1, color: '#e8392f', seg: 8 });
        b.sphere(0.068, { x: s * 0.1, y: 0.33, z: 0.1, color: '#ffffff', finish: 'gloss', seg: 14 });
        b.sphere(0.036, { x: s * 0.1, y: 0.335, z: 0.152, color: '#241433', finish: 'gloss', seg: 10 });
        b.sphere(0.026, { x: s * 0.17, y: 0.06, z: 0.19, sz: 0.4, color: '#ff9fb5', seg: 8 });
      }
      b.torus(0.06, 0.012, { y: 0.07, z: 0.205, rz: PI, arc: PI, color: '#7a1420', seg: 12 });
    }),
  );
  const claws = [-1, 1].map((s) => {
    const c = model((b) => {
      b.capsule(0.045, 0.14, { x: s * 0.06, y: 0.02, rz: s * 1.1, color: '#e8392f', finish: 'gloss' });
      b.sphere(0.13, { x: s * 0.2, y: 0.1, sx: 0.85, sz: 0.62, color: '#e8392f', top: '#ff8a66', finish: 'gloss', seg: 16 });
      b.cone(0.07, 0.17, { x: s * 0.15, y: 0.24, rz: 0.25 * s, sz: 0.6, color: '#ff6a4f', finish: 'gloss', seg: 10 });
      b.cone(0.05, 0.14, { x: s * 0.27, y: 0.22, rz: -0.35 * s, sz: 0.6, color: '#ff6a4f', finish: 'gloss', seg: 10 });
    });
    c.position.set(s * 0.28, 0.04, 0.08);
    return c;
  });
  const legs = [-1, 1].map((s) =>
    model((b) => {
      for (const z of [-0.14, 0, 0.13]) b.capsule(0.028, 0.2, { x: s * 0.34, y: -0.1, z, rz: s * 0.75, color: '#c92a26', finish: 'gloss' });
    }),
  );
  g.add(...claws, ...legs);
  return { g: shaded(g), claws, legs };
}
const beach: Theme = {
  music: 'dj1',
  sky: { top: '#2f9df0', horizon: '#c9f3ff', glsl: 'float cl=smoothstep(.5,.78,fbm(s*vec2(1.3,2.6)+t*.02)); k=mix(k,vec3(1.),cl*smoothstep(.02,.2,h)*.8);' },
  light: { key: '#fff0cf', power: 2.5, from: [-5.5, 10, 3.5], up: '#e6f8ff', down: '#e0c08a', soft: 1.35, fill: '#9fe0ff', rim: '#fff2c4', env: 0.5 },
  ground: {
    y: -0.5,
    colors: ['#8ff5dc', '#26c0e0', '#1087cf', '#ffe9b0'],
    islets: [
      [1.75, -4.95, 0.95],
      [-2.45, -5.25, 0.7],
      [2.6, 4.2, 0.7],
      [-2.55, 4.3, 0.7],
      [-2.7, -1.75, 0.62],
      [3.05, 0.35, 0.55],
    ],
    glsl: `float q=d-.42; float deep=smoothstep(0.,2.6,q+(noise(p*.55+t*.06)-.5)*1.1);
vec3 k=mix(a,b,deep); k=mix(k,c,smoothstep(2.2,6.5,q));
vec2 w=p+vec2(sin(p.y*.9+t*.7),cos(p.x*.8+t*.6))*.16;
vec2 v=cells(w*1.15,t*1.1); float net=smoothstep(.2,.0,v.y-v.x); k+=net*net*.42*(1.-deep*.62);
vec2 v2=cells(w*.52+4.,t*.7); k+=smoothstep(.13,.0,v2.y-v2.x)*.12;
k*=1.-.2*smoothstep(1.1,.2,land(p-vec2(.5,.55)));
float n=noise(p*2.6+t*.35)*.34+noise(p*6.)*.1; float beat=.5+.5*sin(t*.9);
float f1=q-.16-beat*.26-n*.5; k=mix(k,vec3(1.),smoothstep(.1,.02,abs(f1))*.95);
k=mix(k,mix(a,vec3(1.),.55),smoothstep(.02,-.25,f1)*.75);
float f2=q-.85-beat*.22-n*.7; k=mix(k,vec3(1.),smoothstep(.06,.0,abs(f2))*.5);
float gl=smoothstep(.93,1.,noise(p*5.+vec2(t*.9,-t*.5))); return k+gl*.5*deep;`,
  },
  land: {
    edge: 0.1,
    paint(g, c) {
      const rnd = mulberry32(4);
      fillAll(g, c, '#ffe0a0');
      // the wind made waves in it
      for (let i = 0; i < 120; i++) {
        g.strokeStyle = i % 2 ? 'rgba(255,246,214,.5)' : 'rgba(222,170,98,.24)';
        g.lineWidth = 0.035;
        g.beginPath();
        const z = lerp(c.box.z0, c.box.z1, i / 120);
        for (let x = -3; x <= 3; x += 0.15) g.lineTo(x, z + Math.sin(x * 2.1 + z * 1.3) * 0.11 + Math.sin(x * 5 + i) * 0.02);
        g.stroke();
      }
      specks(g, c, rnd, 2600, ['#f6c77c', '#fff1cb', '#e9b268', '#ffffff'], 0.008, 0.022);
      // wet along the edge
      outline(g, c);
      g.strokeStyle = 'rgba(214,160,92,.5)';
      g.lineWidth = 0.5;
      g.stroke();
      // somebody walked here
      for (let i = 0; i < 9; i++) pawPrint(g, Math.sin(i * 0.7) * 0.35 + (i % 2 ? 0.13 : -0.13) - 0.25, 3.3 - i * 0.62, 0.17, 'rgba(205,146,76,.55)', Math.cos(i * 0.7) * -0.25);
      // shells and stars
      const star = (x: number, z: number, s: number, col: string) => {
        g.save();
        g.translate(x, z);
        g.rotate(x * 3);
        for (const [k, w] of [[dark(col, 0.25), 1.16], [col, 1], [pale(col, 0.45), 0.5]] as const) {
          g.fillStyle = k;
          g.beginPath();
          for (let i = 0; i < 40; i++) {
            const a = (i / 40) * TAU;
            const r = s * w * (0.58 + 0.42 * Math.cos(a * 5));
            g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          g.fill();
        }
        g.restore();
      };
      star(0.85, 3.3, 0.2, '#ff7d5c');
      star(-1.55, 0.55, 0.22, '#ff9f43');
      star(1.35, -2.4, 0.2, '#ff6f8f');
      star(-1.25, -3.75, 0.17, '#b78bff');
      const shell = (x: number, z: number, s: number, col: string) => {
        g.save();
        g.translate(x, z);
        g.rotate(z);
        for (let i = -3; i <= 3; i++) {
          g.fillStyle = i % 2 ? pale(col, 0.5) : col;
          g.beginPath();
          g.ellipse(Math.sin(i * 0.33) * s * 0.55, -Math.cos(i * 0.33) * s * 0.55, s * 0.15, s * 0.55, i * 0.33, 0, TAU);
          g.fill();
        }
        g.restore();
      };
      shell(-0.85, 2.5, 0.19, '#ff9dbb');
      shell(0.95, 0.1, 0.17, '#f2b6ff');
      shell(-1.05, -2.35, 0.16, '#ffc27a');
    },
    side: { out: (t) => 0.14 + t * 0.42, colors: ['#ffe3a8', '#f6cf8c', '#d9a865'] },
  },
  rim: {
    r: 0.125,
    lift: 0.17,
    long: 0.34,
    paint(g) {
      g.fillStyle = '#d9a566';
      g.fillRect(0, 0, 128, 128);
      for (const o of [-128, 0, 128]) {
        g.strokeStyle = '#8d5a30';
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(o - 20, 148);
        g.lineTo(o + 148, -20);
        g.stroke();
        g.strokeStyle = '#ffe3b3';
        g.lineWidth = 34;
        g.beginPath();
        g.moveTo(o + 44, 148);
        g.lineTo(o + 212, -20);
        g.stroke();
      }
    },
  },
  ball: '#ff2f7d',
  flag: '#ff4f6d',
  tee: ['#3fc8d8', '#ffffff'],
  wall: 0.35,
  dust: '#ffe7b4',
  hero: [0, 1.5, -5.7],
  build(s) {
    const { c, rnd } = s;
    // posts for the rope, each with a coloured hat
    s.group.add(
      model((b) => {
        const hats = ['#ff5a7a', '#ffffff', '#2fb7d6', '#ffffff', '#ffc23d', '#ffffff'];
        along(c, 0.78, (x, y, z, _a, i) => {
          b.cyl(0.1, 0.115, 0.46, { x, y: y + 0.1, z, color: '#a8713f', top: '#e6b67e', finish: 'satin', seg: 12 });
          b.sphere(0.115, { x, y: y + 0.34, z, sy: 0.6, color: dark(hats[i % 6], 0.1), top: hats[i % 6], finish: 'gloss', seg: 14 });
        });
      }),
    );
    // little islands with palms
    const mound = (x: number, z: number, r: number) => s.add(shaded(model((b) => b.sphere(r * 1.12, { sy: 0.36, color: '#e8bd78', top: '#ffe9b4', finish: 'fabric', seg: 30 }))), x, -0.62, z);
    for (const [x, z, r, h] of [[-2.45, -5.25, 0.7, 1.7], [2.6, 4.2, 0.7, 1.55], [-2.55, 4.3, 0.7, 1.7]] as const) {
      mound(x, z, r);
      s.take(x, z, r + 0.15);
      const p = palm(rnd, h);
      s.add(p.g, x, -0.35, z, x > 0 ? -0.35 : PI * 0.95, 0.86);
      s.tick((t) => p.crown.rotation.set(Math.sin(t * 1.1 + x) * 0.05, Math.sin(t * 0.7 + z) * 0.06, Math.cos(t * 0.9 + x) * 0.05));
    }
    // a castle of sand, and a surfboard
    mound(-2.7, -1.75, 0.62);
    s.take(-2.7, -1.75, 0.75);
    s.add(
      shaded(
        model((b) => {
          const q = { color: '#d9a055', top: '#ffe2a0', finish: 'fabric' } as const;
          b.box(0.72, 0.34, 0.5, { y: 0.15, ...q, r: 0.03 });
          for (const [x, z, h, r2] of [[-0.36, 0.22, 0.5, 0.15], [0.36, 0.22, 0.5, 0.15], [-0.32, -0.25, 0.62, 0.15], [0.32, -0.25, 0.62, 0.15], [0, -0.05, 0.86, 0.2]]) {
            b.cyl(r2 * 0.88, r2, h, { x, y: h / 2, z, ...q, seg: 16 });
            for (let i = 0; i < 6; i++) b.box(0.07, 0.08, 0.07, { x: x + Math.cos(i * 1.047) * r2 * 0.78, y: h + 0.03, z: z + Math.sin(i * 1.047) * r2 * 0.78, ry: -i * 1.047, ...q, r: 0.01 });
          }
          b.cyl(0.1, 0.1, 0.03, { y: 0.13, z: 0.255, rx: PI / 2, color: '#a8683a', seg: 14 });
          b.cyl(0.012, 0.012, 0.4, { y: 1.05, z: -0.05, color: '#ffffff', seg: 6 });
          b.box(0.22, 0.14, 0.015, { x: 0.115, y: 1.17, z: -0.05, color: '#ff4f6d', r: 0.005 });
          for (const [x, z, c2] of [[-0.14, 0.27, '#ff9dbb'], [0.16, 0.27, '#8fe0f0']] as const) b.sphere(0.05, { x, y: 0.2, z, sz: 0.5, color: c2, finish: 'gloss', seg: 8 });
        }),
      ),
      -2.62,
      -0.36,
      -1.75,
      0.35,
      1.05,
    );
    mound(3.05, 0.35, 0.55);
    s.take(3.05, 0.35, 0.6);
    s.add(
      shaded(
        model((b) => {
          b.sphere(0.9, { y: 0.75, sx: 0.3, sz: 0.06, color: '#ff5f8f', top: '#ffb52e', finish: 'gloss', seg: 28 });
          b.sphere(0.9, { y: 0.75, z: 0.012, sx: 0.07, sz: 0.06, sy: 0.97, color: '#ffffff', finish: 'gloss', seg: 20 });
          b.cone(0.1, 0.16, { y: 0.2, z: -0.08, color: '#35b9ee', seg: 8 });
        }),
      ),
      2.85,
      -0.4,
      0.3,
      -0.35,
    ).rotation.z = -0.12;
    // a boat in the distance
    const boat = s.add(
      shaded(
        model((b) => {
          b.sphere(0.9, { sx: 1.2, sy: 0.5, sz: 0.55, theta: [PI / 2, PI / 2], y: 0.35, color: '#c92f4b', top: '#ff6b7f', finish: 'gloss', seg: 26 });
          b.box(1.9, 0.07, 0.85, { y: 0.37, color: '#fff3dc', r: 0.03 });
          b.cyl(0.035, 0.045, 2.5, { y: 1.6, color: '#c58a54', top: '#f0c38e', seg: 10 });
          const sail = (w: number, h: number, k: number, col: string) => {
            const q = new THREE.Shape();
            q.moveTo(0.06 * k, 0);
            q.quadraticCurveTo(w * 0.75 * k, h * 0.35, 0.06 * k, h);
            q.closePath();
            b.shape(q, 0.03, { y: 0.55, color: dark(col, 0.06), top: col, finish: 'satin' });
          };
          sail(1.35, 2.15, 1, '#ffffff');
          sail(0.95, 1.75, -1, '#ffd34d');
          b.sphere(0.06, { y: 2.88, color: '#ff4f6d', seg: 10 });
        }),
      ),
      -0.75,
      -0.45,
      -6.3,
      0.25,
    );
    s.take(-0.75, -6.3, 1.3);
    s.tick((t) => {
      boat.rotation.z = Math.sin(t * 0.9) * 0.05;
      boat.position.y = -0.45 + Math.sin(t * 1.2) * 0.04;
    });
    // all sorts of things that float
    const floats = s.scatter(
      9,
      0.52,
      (i) => {
        const g = new THREE.Group();
        g.add(
          shaded(
            model((b) => {
              if (i % 3 === 0) {
                // a swimming ring
                const col = ['#ff5f8f', '#35b9ee', '#ffb52e'][i % 3 ? 1 : (i / 3) % 3];
                for (let k = 0; k < 12; k++) b.torus(0.36, 0.14, { rx: PI / 2, rz: (k / 12) * TAU, arc: TAU / 12 + 0.01, y: 0.1, color: k % 2 ? '#ffffff' : col, finish: 'gloss', seg: 6 });
              } else if (i % 3 === 1) {
                for (let k = 0; k < 6; k++) b.sphere(0.36, { y: 0.28, phi: [(k / 6) * TAU, TAU / 6], color: ['#ff4f6d', '#ffffff', '#35b9ee', '#ffffff', '#ffc933', '#ffffff'][k], finish: 'gloss', seg: 24 });
                b.cyl(0.07, 0.07, 0.03, { y: 0.63, color: '#ffffff', finish: 'gloss', seg: 14 });
              } else {
                b.sphere(0.34, { y: 0.16, sx: 1.2, sy: 0.75, color: '#ffb91f', top: '#ffe45e', finish: 'gloss', seg: 20 });
                b.sphere(0.21, { x: 0.24, y: 0.52, color: '#ffc62e', top: '#ffec7c', finish: 'gloss', seg: 18 });
                b.sphere(0.1, { x: 0.45, y: 0.49, sy: 0.45, color: '#ff8a2b', finish: 'gloss', seg: 12 });
                for (const z of [-0.11, 0.11]) b.sphere(0.032, { x: 0.38, y: 0.6, z, color: '#2b1838', finish: 'gloss', seg: 8 });
              }
            }),
          ),
        );
        return g;
      },
      { gap: 0.95, y: -0.52 },
    );
    s.tick((t) =>
      floats.forEach((f, i) => {
        f.position.y = -0.53 + Math.sin(t * 1.3 + i * 2) * 0.04;
        f.rotation.z = Math.sin(t * 1.1 + i) * 0.08;
        f.rotation.y += Math.sin(i * 9) * 0.0012;
      }),
    );
    // birds
    const birds = [0, 1, 2].map((i) => {
      const g = new THREE.Group();
      const wings = [-1, 1].map((k) => {
        const w = model((b) => b.sphere(0.3, { x: k * 0.27, sy: 0.12, sz: 0.34, color: '#dfe8f2', top: '#ffffff', finish: 'satin', seg: 12 }));
        g.add(w);
        return w;
      });
      g.add(model((b) => { b.sphere(0.11, { sz: 2.1, color: '#ffffff', finish: 'satin', seg: 12 }); b.cone(0.04, 0.12, { z: 0.27, rx: PI / 2, color: '#ffab2e', seg: 8 }); }));
      s.add(g);
      s.tick((t) => {
        const a = t * 0.24 + i * 2.1;
        g.position.set(Math.cos(a) * (4.4 + i * 0.4), 3.1 + i * 0.35, -1 + Math.sin(a) * 5.4);
        g.rotation.y = Math.atan2(-Math.sin(a) * 4.4, Math.cos(a) * 5.4);
        wings.forEach((w, k) => (w.rotation.z = (k ? 1 : -1) * (0.15 + Math.sin(t * 6 + i) * 0.38)));
      });
      return g;
    });
    void birds;
    s.group.add(drift(c, s.time, { n: 60, colors: ['#ffffff', '#fff3b8'], size: 0.07, speed: 0.25, add: true, high: 2.5, low: -0.4 }));
  },
  seat(s) {
    const g = new THREE.Group();
    g.add(
      model((b) => {
        b.sphere(1.05, { y: -0.52, sy: 0.42, color: '#e8bd78', top: '#ffe9b4', finish: 'fabric', seg: 32 });
        b.cyl(0.86, 0.86, 0.07, { y: -0.05, color: '#ffffff', finish: 'fabric', seg: 32 });
        for (let i = -3; i <= 3; i++) b.box(0.13, 0.075, Math.sqrt(0.72 - (i * 0.24) ** 2 * 0.98) * 2, { x: i * 0.24, y: -0.048, color: i % 2 ? '#35b9ee' : '#ff5f8f', finish: 'fabric', r: 0.01 });
      }),
    );
    const p = parasol('#ff4f6d', '#fff7ea');
    p.position.set(0.78, -0.25, -0.5);
    p.rotation.z = -0.18;
    p.scale.setScalar(0.95);
    g.add(p);
    void s;
    return g;
  },
  mover(_m, _i, s) {
    const k = crab();
    s.tick((t) => {
      k.claws.forEach((w, i) => (w.rotation.z = Math.sin(t * 5 + i * 2.2) * 0.28));
      k.legs.forEach((w, i) => (w.rotation.x = Math.sin(t * 15 + i * PI) * 0.22));
      k.g.position.y = Math.abs(Math.sin(t * 15)) * 0.025;
    });
    // (it walks sideways and looks at you)
    const turn = new THREE.Group().add(k.g);
    turn.rotation.y = PI / 2;
    return turn;
  },
};

/* ================= 2. London in the evening ================= */

export function lampPost(h = 2.1, light = '#ffd88a') {
  const g = new THREE.Group();
  g.add(
    shaded(
      model((b) => {
        const iron = { color: '#15182e', top: '#3b4272', finish: 'gloss' } as const;
        b.cyl(0.1, 0.17, 0.16, { y: 0.08, ...iron, seg: 14 });
        b.cyl(0.07, 0.1, 0.22, { y: 0.26, ...iron, seg: 14 });
        b.cyl(0.035, 0.05, h - 0.3, { y: 0.3 + (h - 0.3) / 2, ...iron, seg: 12 });
        b.torus(0.06, 0.02, { y: h * 0.55, rx: PI / 2, color: '#e9b04a', finish: 'metal', seg: 16 });
        b.cyl(0.13, 0.05, 0.1, { y: h + 0.03, ...iron, seg: 12 });
        b.cone(0.2, 0.18, { y: h + 0.48, ...iron, seg: 12 });
        b.sphere(0.045, { y: h + 0.6, color: '#e9b04a', finish: 'metal', seg: 10 });
        for (let i = 0; i < 4; i++) b.cyl(0.012, 0.012, 0.34, { x: Math.cos((i / 4) * TAU) * 0.13, y: h + 0.23, z: Math.sin((i / 4) * TAU) * 0.13, ...iron, seg: 6 });
      }),
    ),
    unlit(model((b) => b.sphere(0.115, { y: h + 0.23, sy: 1.25, color: '#fff2c4', top: '#ffffff', seg: 16 }))),
    glow(light, 1.9, V(0, h + 0.23, 0), 0.75),
  );
  return g;
}
function phoneBox() {
  const g = new THREE.Group();
  g.add(
    shaded(
      model((b) => {
        const red = { color: '#a80f22', top: '#f0343f', finish: 'gloss' } as const;
        b.box(0.94, 0.14, 0.94, { y: 0.07, color: '#7c0c1b', r: 0.03, finish: 'gloss' });
        for (const x of [-0.39, 0.39]) for (const z of [-0.39, 0.39]) b.box(0.12, 1.75, 0.12, { x, y: 0.95, z, ...red, r: 0.02 });
        b.box(0.94, 0.24, 0.94, { y: 1.9, ...red, r: 0.04 });
        b.sphere(0.58, { y: 1.96, sy: 0.36, sx: 0.84, sz: 0.84, ...red, seg: 24 });
        for (let f = 0; f < 4; f++)
          b.within(1, [0, 0, 0], (m) => {
            m.box(0.62, 0.11, 0.05, { y: 1.9, z: 0.475, color: '#fff6df', r: 0.01 });
            m.box(0.68, 0.2, 0.05, { y: 0.25, z: 0.4, ...red, r: 0.01 });
            for (const x of [-0.12, 0.12]) m.box(0.025, 1.4, 0.03, { x, y: 1.04, z: 0.41, ...red, r: 0.005 });
            for (let i = 0; i < 6; i++) m.box(0.68, 0.025, 0.03, { y: 0.48 + i * 0.225, z: 0.41, ...red, r: 0.005 });
          }, (f * PI) / 2);
      }),
    ),
    unlit(model((b) => b.box(0.7, 1.45, 0.7, { y: 1.06, color: '#ffca74', top: '#fff0c0', r: 0.02 }))),
    glow('#ffc46a', 2.1, V(0, 1.1, 0.3), 0.4),
  );
  return g;
}
function doubleDecker() {
  const g = new THREE.Group();
  g.add(
    shaded(
      model((b) => {
        b.box(3.3, 1.75, 1.15, { y: 1.12, color: '#b80f25', top: '#f5333f', r: 0.17, seg: 3, finish: 'gloss' });
        b.box(3.34, 0.09, 1.19, { y: 1.08, color: '#ffe9c4', r: 0.03, finish: 'gloss' });
        b.box(3.2, 0.05, 1.05, { y: 2.0, color: '#ffffff', r: 0.02, finish: 'gloss' });
        for (const x of [-1.05, 1.05]) for (const z of [-0.52, 0.52]) {
          b.cyl(0.28, 0.28, 0.16, { x, y: 0.28, z, rx: PI / 2, color: '#1b1830', seg: 22 });
          b.cyl(0.13, 0.13, 0.18, { x, y: 0.28, z, rx: PI / 2, color: '#d6dbef', finish: 'metal', seg: 16 });
        }
      }),
    ),
    unlit(
      model((b) => {
        for (const y of [0.75, 1.5]) for (const z of [-0.585, 0.585]) for (let i = 0; i < 6; i++) b.box(0.42, 0.42, 0.03, { x: -1.3 + i * 0.52, y, z, color: '#ffc86b', top: '#fff2c9', r: 0.04 });
        for (const y of [0.78, 1.5]) for (const x of [-1.66, 1.66]) b.box(0.03, 0.44, 0.86, { x, y, color: '#ffd68a', top: '#fff2c9', r: 0.04 });
        for (const z of [-0.38, 0.38]) b.sphere(0.09, { x: 1.66, y: 0.42, z, sx: 0.4, color: '#fffbe2', seg: 12 });
      }),
    ),
    glow('#fff0b0', 1.6, V(1.8, 0.42, 0), 0.6),
  );
  return g;
}
function cab() {
  const g = new THREE.Group();
  g.add(
    shaded(
      model((b) => {
        b.box(1.75, 0.42, 0.82, { y: 0.42, color: '#14142a', top: '#343860', r: 0.15, seg: 3, finish: 'gloss' });
        b.box(1.02, 0.42, 0.74, { x: -0.12, y: 0.78, color: '#1b1c38', top: '#40457a', r: 0.16, seg: 3, finish: 'gloss' });
        for (const x of [-0.55, 0.55]) for (const z of [-0.38, 0.38]) {
          b.cyl(0.19, 0.19, 0.12, { x, y: 0.19, z, rx: PI / 2, color: '#100e1e', seg: 18 });
          b.cyl(0.09, 0.09, 0.14, { x, y: 0.19, z, rx: PI / 2, color: '#dfe3f4', finish: 'metal', seg: 14 });
        }
      }),
    ),
    unlit(
      model((b) => {
        for (const z of [-0.375, 0.375]) for (const x of [-0.36, 0.1]) b.box(0.38, 0.24, 0.02, { x, y: 0.82, z, color: '#ffc871', top: '#fff0c4', r: 0.03 });
        b.box(0.34, 0.12, 0.2, { x: -0.1, y: 1.05, color: '#ffb52e', top: '#ffe48a', r: 0.04 });
        for (const z of [-0.26, 0.26]) b.sphere(0.07, { x: 0.87, y: 0.44, z, sx: 0.4, color: '#fffbe2', seg: 10 });
      }),
    ),
    glow('#fff0b0', 1.1, V(1, 0.44, 0), 0.6),
  );
  return g;
}
function townhouse(w: number, h: number, wall: string, door: string, rnd: () => number) {
  const g = new THREE.Group();
  const wins: [number, number, boolean][] = [];
  const cols = Math.round(w / 0.62);
  for (let r = 0; r < Math.floor((h - 1) / 0.85) + 1; r++) for (let k = 0; k < cols; k++) if (r || k !== cols - 1) wins.push([(k - (cols - 1) / 2) * 0.62, 0.72 + r * 0.85, rnd() < 0.7]);
  g.add(
    shaded(
      model((b) => {
        b.box(w, h, 1.3, { y: h / 2, color: dark(wall, 0.35), top: wall, r: 0.02 });
        b.box(w + 0.1, 0.1, 1.4, { y: h + 0.03, color: '#efe3d2', r: 0.02 });
        b.box(w, 0.5, 1.0, { y: h + 0.28, color: '#2e2b52', top: '#565390', r: 0.06 });
        for (const x of [-w * 0.3, w * 0.3]) {
          b.box(0.34, 0.6, 0.34, { x, y: h + 0.72, color: dark(wall, 0.3), top: wall, r: 0.02 });
          for (const q of [-0.08, 0.08]) b.cyl(0.05, 0.06, 0.2, { x: x + q, y: h + 1.1, color: '#d9774a', seg: 8 });
        }
        for (const [x, y] of wins) {
          b.box(0.4, 0.58, 0.05, { x, y, z: 0.65, color: '#fff4e2', r: 0.01 });
          b.box(0.46, 0.05, 0.12, { x, y: y - 0.3, z: 0.68, color: '#fff4e2', r: 0.01 });
        }
        const dx = ((cols - 1) / 2) * 0.62;
        b.box(0.46, 0.95, 0.07, { x: dx, y: 0.48, z: 0.65, color: '#fff4e2', r: 0.02 });
        b.box(0.34, 0.84, 0.08, { x: dx, y: 0.44, z: 0.665, color: dark(door, 0.2), top: door, r: 0.02, finish: 'gloss' });
        b.sphere(0.03, { x: dx + 0.1, y: 0.44, z: 0.72, color: '#ffd34d', finish: 'metal', seg: 8 });
      }),
    ),
    unlit(
      model((b) => {
        for (const [x, y, on] of wins) for (const q of [-0.085, 0.085]) for (const p of [-0.125, 0.125]) b.box(0.145, 0.225, 0.02, { x: x + q, y: y + p, z: 0.68, color: on ? '#ffbf62' : '#3b3f86', top: on ? '#ffe9a8' : '#5c63b8', r: 0.005 });
      }),
    ),
  );
  return g;
}
const LAMPS: [number, number][] = [
  [-3.35, 3.4],
  [-3.35, -0.6],
  [0.45, 2.35],
  [3.35, -4.3],
  [-1.2, -4.6],
  [2.5, 4.3],
];
const london: Theme = {
  music: 'dr2',
  sky: { top: '#1d1f63', horizon: '#ff9f86', glsl: 'float cl=smoothstep(.42,.75,fbm(s*vec2(1.,3.)+t*.01)); k=mix(k,vec3(1.,.55,.6),cl*.35*(1.-h)*smoothstep(.02,.2,h)); k+=step(.9985,hash(floor(s*40.)))*smoothstep(.2,.6,h);' },
  light: { key: '#ffd0b0', power: 1.5, from: [-6, 9, 3], up: '#9a92e8', down: '#5a3c74', soft: 1.15, fill: '#8f8cff', rim: '#ff9fb0', env: 0.36 },
  ground: {
    y: -0.2,
    colors: ['#2e3164', '#565a9c', '#ffc46a', '#ffd9a0'],
    lamps: [...LAMPS.map(([x, z]): [number, number, number] => [x, z, 1.9]), [1.9, 1.75, 1.6]],
    from: 9,
    glsl: `float walk=smoothstep(1.5,1.47,d);
vec2 q=p*1.35; vec2 f=fract(q); float seam=smoothstep(.0,.035,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
vec3 slab=b*(.86+.22*hash(floor(q)))*(.72+.28*seam);
vec2 g=p*3.4; g.x+=.5*floor(mod(g.y,2.)); vec2 h2=abs(fract(g)-.5); float cob=smoothstep(.5,.34,max(h2.x,h2.y)); vec3 road=a*(.55+.5*cob*(.75+.5*hash(floor(g))));
float kerb=smoothstep(.07,.05,abs(d-1.5)); vec3 k=mix(road,slab,walk); k=mix(k,vec3(.62,.58,.72),kerb);
k=mix(k,e,(smoothstep(.03,.02,abs(d-1.82))+smoothstep(.03,.02,abs(d-1.97)))*.85);
k*=1.-.45*smoothstep(.9,.1,land(p-vec2(.35,.3)));
float wet=smoothstep(.45,.7,fbm(p*.7+3.)); float l=lit(p); k+=c*l*(.34+.3*wet*cob)*(.5+k*2.2); k+=vec3(.16,.13,.34)*wet*.35*(1.-walk); return k;`,
  },
  land: {
    edge: 0.14,
    paint(g, c) {
      const rnd = mulberry32(12);
      fillAll(g, c, '#a8708a');
      // old stones in a herringbone pattern
      const w = 0.44;
      const h = 0.22;
      const tones = ['#ffcfa6', '#f9bd98', '#f2ae98', '#ffdcb4', '#eaa392', '#ffc79c'];
      g.save();
      g.rotate(PI / 4);
      for (let j = -50; j < 50; j++)
        for (let i = -14; i < 14; i++) {
          const x = i * w * 2 + j * h;
          const y = j * h;
          for (const [a, b, p, q] of [[x, y, w, h], [x + w, y - h, h, w]]) {
            const col = tones[Math.floor(rnd() * 6)];
            g.fillStyle = col;
            g.beginPath();
            g.roundRect(a + 0.012, b + 0.012, p - 0.024, q - 0.024, 0.035);
            g.fill();
            g.fillStyle = 'rgba(255,255,255,.2)';
            g.fillRect(a + 0.035, b + 0.03, p - 0.07, 0.025);
          }
        }
      g.restore();
      // a light border, and the light of the lamps on it
      outline(g, c, -0.26);
      g.strokeStyle = 'rgba(255,244,220,.9)';
      g.lineWidth = 0.05;
      g.stroke();
      for (const [x, z, r] of [[-2.05, 0.9, 1.5], [0.2, -2.6, 1.3], [-1.65, 4.1, 1.2]]) {
        const k = g.createRadialGradient(x, z, 0, x, z, r);
        k.addColorStop(0, 'rgba(255,236,160,.6)');
        k.addColorStop(1, 'rgba(255,220,140,0)');
        g.fillStyle = k;
        g.fillRect(x - r, z - r, r * 2, r * 2);
      }
      // "mind the gap"
      g.fillStyle = '#ffcf3a';
      g.fillRect(-3, 2.95, 2.7, 0.09);
      letters(g, 'MIND THE CAT', -1.65, 2.66, 0.3, '#7a2450');
      pawPrint(g, -1.55, -1.5, 0.75, 'rgba(122,36,80,.4)', 0.5);
    },
    side: { out: (t) => 0.3 + t * 0.03, colors: ['#8d5f78', '#4d3862'], rows: 3 },
  },
  rim: {
    r: 0.155,
    lift: 0.1,
    long: 0.5,
    flat: 0.5,
    paint(g) {
      g.fillStyle = '#f2dfd0';
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#c9423c';
      for (const [x, y] of [[0, 0], [64, 0], [32, 64], [96, 64], [-32, 64]]) {
        g.beginPath();
        g.roundRect(x + 4, y + 4, 56, 56, 6);
        g.fill();
      }
      g.fillStyle = 'rgba(255,190,160,.35)';
      for (const [x, y] of [[0, 0], [64, 0], [32, 64], [96, 64], [-32, 64]]) g.fillRect(x + 8, y + 8, 48, 12);
    },
  },
  ball: '#ffd52e',
  flag: '#e0233b',
  tee: ['#22317e', '#ffffff'],
  wall: 0.6,
  dust: '#ffdcae',
  hero: [0.75, 2.6, -7.6],
  turn: -1.05,
  build(s) {
    const { c, rnd } = s;
    // a string of little lights on the wall
    const bulbs = ['#ffd76a', '#ff8f7a', '#ffe9ae', '#8fd0ff'];
    s.group.add(
      unlit(model((b) => along(c, 0.42, (x, y, z, _a, i) => b.sphere(0.052, { x, y: y + 0.29, z, color: bulbs[i % 4], top: '#ffffff', seg: 10 })))),
      halo(c, '#ffb45e', 0.5, 0.75, 0.34),
    );
    const t = buildTower({ shaft: 9, sides: 4, face: 384 });
    t.show({ at: 12, awake: true });
    t.setTime(7, 10);
    t.shine(1.15);
    s.add(t.group, 0.75, 1.75, -8.2, -0.08, 1.05);
    s.add(glow('#ffdf9a', 4.6, V(0, 0, 0), 0.34), 0.75, 1.9, -6.7);
    for (const [x, z] of LAMPS) {
      s.add(lampPost(), x, -0.2, z);
      s.take(x, z, 0.25);
    }
    s.add(phoneBox(), 2.05, -0.2, 0.9, 0.35, 0.92);
    s.add(cab(), 1.35, -0.2, 3.1, 1.25, 0.92);
    s.take(2.05, 0.9, 0.7);
    s.take(1.35, 3.1, 1);
    // a red letter box
    s.add(
      shaded(
        model((b) => {
          b.cyl(0.26, 0.28, 0.12, { y: 0.06, color: '#17152c', seg: 20 });
          b.cyl(0.24, 0.24, 1.0, { y: 0.6, color: '#b3122a', top: '#f2323f', finish: 'gloss', seg: 24 });
          b.sphere(0.28, { y: 1.1, sy: 0.42, color: '#c4172c', top: '#ff5a5f', finish: 'gloss', seg: 22 });
          b.box(0.26, 0.05, 0.04, { y: 0.95, z: 0.235, color: '#16102a', r: 0.01 });
          b.box(0.2, 0.2, 0.03, { y: 0.72, z: 0.235, color: '#fff4dc', r: 0.01 });
        }),
      ),
      3.3,
      -0.2,
      1.9,
    );
    s.take(3.3, 1.9, 0.4);
    // the street behind it
    const walls = ['#e8b08c', '#f1d9b6', '#c98a92', '#d8c3dc', '#e9a98c'];
    const doors = ['#2f6fe0', '#e23b52', '#23a06b', '#f2b233', '#8b53e0'];
    let x = -11.2;
    for (let i = 0; i < 9; i++) {
      const w = 1.9 + (i % 3) * 0.3;
      if (Math.abs(x + w / 2 - 0.8) > 2.4) s.add(townhouse(w, 2.7 + (i % 2) * 0.85, walls[i % 5], doors[i % 5], rnd), x + w / 2, -0.2, -8.6);
      x += w + 0.06;
    }
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) s.add(townhouse(2.1, 2.7 + ((i + k) & 1) * 0.85, walls[(i + 2 + k) % 5], doors[(i + k + 1) % 5], rnd), k * 6.2, -0.2, -5.5 + i * 2.2, -k * PI * 0.5);
    // the bus comes by
    const bus = s.add(doubleDecker());
    s.tick((now) => {
      const u = (now * 0.055 + 0.52) % 1;
      bus.position.set(lerp(-15, 15, u), -0.2 + Math.abs(Math.sin(now * 9)) * 0.012, -6.15);
    });
    s.group.add(drift(c, s.time, { n: 70, colors: ['#ffe2a0', '#ffb58a', '#b9b0ff'], size: 0.13, speed: 0.16, add: true, high: 3.4, low: 0 }));
  },
  seat: () =>
    model((b) => {
      b.box(1.5, 0.1, 1.3, { y: -0.16, color: '#2c2150', r: 0.05 });
      b.cyl(0.8, 0.84, 0.12, { y: -0.1, color: '#e9b04a', top: '#ffe08a', finish: 'metal', seg: 34 });
      b.sphere(0.82, { y: -0.05, sy: 0.16, color: '#a5122f', top: '#ef3b55', finish: 'fabric', seg: 32 });
      for (const [x, z] of [[-0.72, 0.62], [0.72, 0.62]]) b.sphere(0.08, { x, y: -0.08, z, color: '#ffd76a', finish: 'metal', seg: 12 });
    }),
  spool: () => lampPost(1.5),
};

/* ================= 3. the snow ================= */

export function pine(h: number, snow = 0.7, green = '#1f7a5c') {
  return model((b) => {
    b.cyl(0.08 * h, 0.1 * h, 0.3 * h, { y: 0.12 * h, color: '#5f3a2c', top: '#8f5b3f', seg: 10 });
    for (let i = 0; i < 4; i++) {
      const r = (0.44 - i * 0.092) * h;
      const y = (0.34 + i * 0.2) * h;
      b.cone(r, 0.36 * h, { y, color: dark(green, 0.3), top: mix(green, '#7fe0b0', 0.3), finish: 'satin', seg: 14 });
      if (snow) {
        b.cone(r * 0.78, 0.235 * h, { y: y + 0.068 * h, color: '#dcefff', top: '#ffffff', finish: 'satin', seg: 14 });
        for (let k = 0; k < 7; k++) b.sphere(0.07 * h * snow, { x: Math.cos(k * 0.9 + i) * r * 0.78, y: y - 0.11 * h, z: Math.sin(k * 0.9 + i) * r * 0.78, sy: 0.55, color: '#e4f3ff', top: '#ffffff', finish: 'satin', seg: 8 });
      }
    }
  });
}
function snowman() {
  return model((b) => {
    const w = { color: '#cfe4fa', top: '#ffffff', finish: 'satin' } as const;
    b.sphere(0.46, { y: 0.38, sy: 0.9, ...w, seg: 22 });
    b.sphere(0.33, { y: 0.95, ...w, seg: 20 });
    b.sphere(0.25, { y: 1.4, ...w, seg: 20 });
    for (const s of [-1, 1]) {
      b.cone(0.085, 0.17, { x: s * 0.14, y: 1.64, rz: -s * 0.25, ...w, seg: 10 });
      b.sphere(0.032, { x: s * 0.09, y: 1.45, z: 0.225, color: '#1d1630', finish: 'gloss', seg: 8 });
      b.capsule(0.022, 0.46, { x: s * 0.5, y: 1.1, rz: -s * 1.05, color: '#6b4330' });
      b.sphere(0.07, { x: s * 0.74, y: 1.24, color: '#e8375a', finish: 'fabric', seg: 10 });
    }
    b.cone(0.045, 0.28, { y: 1.38, z: 0.34, rx: PI / 2, color: '#ff8a2b', seg: 10 });
    b.torus(0.25, 0.07, { y: 1.19, rx: PI / 2, color: '#e8375a', top: '#ff7a8f', finish: 'fabric', seg: 20 });
    b.capsule(0.06, 0.26, { x: 0.15, y: 1.0, z: 0.28, rx: -0.15, color: '#e8375a', top: '#ff7a8f', finish: 'fabric' });
    for (const y of [0.85, 1.0]) b.sphere(0.035, { y, z: 0.325, color: '#1d1630', finish: 'gloss', seg: 8 });
  });
}
function cabin() {
  const g = new THREE.Group();
  g.add(
    shaded(
      model((b) => {
        for (let i = 0; i < 7; i++) {
          for (const z of [-0.8, 0.8]) b.capsule(0.12, 2.1, { y: 0.12 + i * 0.21, z, rz: PI / 2, color: '#7c4a2e', top: '#c98650', finish: 'satin' });
          for (const x of [-1.05, 1.05]) b.capsule(0.12, 1.5, { x, y: 0.2 + i * 0.21, rx: PI / 2, color: '#70422a', top: '#b97746', finish: 'satin' });
        }
        for (const s of [-1, 1]) {
          b.box(2.75, 0.16, 1.5, { y: 2.0, z: s * 0.56, rx: s * 0.72, color: '#8d3b3b', r: 0.05 });
          b.box(2.85, 0.24, 1.5, { y: 2.14, z: s * 0.58, rx: s * 0.72, color: '#d7eafc', top: '#ffffff', r: 0.12, seg: 3, finish: 'satin' });
        }
        b.box(0.42, 0.95, 0.42, { x: 0.65, y: 2.5, z: -0.3, color: '#8c6a72', top: '#c7a3a2', r: 0.04 });
        b.sphere(0.28, { x: 0.65, y: 3.0, z: -0.3, sy: 0.4, color: '#ffffff', finish: 'satin', seg: 14 });
        b.box(0.52, 0.95, 0.1, { y: 0.5, z: 0.92, color: '#a8283f', top: '#e8485c', r: 0.03, finish: 'satin' });
        for (const x of [-0.66, 0.66]) b.box(0.56, 0.56, 0.08, { x, y: 0.82, z: 0.92, color: '#fff3dd', r: 0.02 });
        b.torus(0.15, 0.045, { y: 0.72, z: 0.99, color: '#1f8a52', top: '#5fd48c', finish: 'fabric', seg: 18 });
      }),
    ),
    unlit(model((b) => { for (const x of [-0.66, 0.66]) for (const p of [-0.11, 0.11]) for (const q of [-0.11, 0.11]) b.box(0.19, 0.19, 0.03, { x: x + p, y: 0.82 + q, z: 0.96, color: '#ffc062', top: '#ffefb0', r: 0.01 }); })),
    glow('#ffc46a', 2.6, V(0, 0.8, 1.2), 0.5),
  );
  return g;
}
const snow: Theme = {
  music: 'dr4',
  sky: { top: '#4f9eea', horizon: '#eef8ff', glsl: 'float cl=smoothstep(.5,.8,fbm(s*vec2(1.1,2.4)+t*.015)); k=mix(k,vec3(1.),cl*.7*smoothstep(.02,.2,h));' },
  light: { key: '#fff3dd', power: 2.05, from: [-6.5, 8, 2.5], up: '#e9f6ff', down: '#9db8ec', soft: 1.25, fill: '#a9c8ff', rim: '#ffe6f2', env: 0.42 },
  ground: {
    y: -0.5,
    colors: ['#f4faff', '#bcd8fa', '#8fb6ee', '#ffffff'],
    glsl: `float n=fbm(p*.42); float n2=fbm(p*.42+vec2(.22,.16)); float slope=(n-n2)*5.5; vec3 k=mix(a,b,smoothstep(-.1,.75,slope+.28));
k=mix(k,c,smoothstep(1.5,.2,land(p-vec2(.75,.5)))*.62); k=mix(k,a,smoothstep(.35,.0,d)*.5);
vec2 tr=p*vec2(1.,.25); float ski=smoothstep(.05,.02,abs(fract((p.x*.8+sin(p.y*.55)*1.1)*.34)-.5))*smoothstep(1.6,2.6,d); k=mix(k,c,ski*.35);
float gl=step(.9955,hash(floor(p*26.)))*(.5+.5*sin(t*3.+hash(floor(p*26.)+4.)*30.)); return k+gl*.7;`,
  },
  land: {
    edge: 0.12,
    paint(g, c) {
      const rnd = mulberry32(9);
      fillAll(g, c, '#9fd0f8');
      // combed by the machine
      for (let x = -3; x < 3; x += 0.085) {
        g.strokeStyle = Math.round(x / 0.085) % 2 ? 'rgba(255,255,255,.34)' : 'rgba(84,140,214,.17)';
        g.lineWidth = 0.04;
        g.beginPath();
        for (let z = -6; z < 6.4; z += 0.2) g.lineTo(x + Math.sin(z * 0.8) * 0.09, z);
        g.stroke();
      }
      // the top of the hill is pure snow
      for (const [x, z, r, a] of [[0.2, 0.5, 1.7, 0.95], [-0.35, -3.6, 1.1, 0.5]]) {
        const k = g.createRadialGradient(x, z, 0, x, z, r);
        k.addColorStop(0, `rgba(255,255,255,${a})`);
        k.addColorStop(0.55, `rgba(246,251,255,${a * 0.6})`);
        k.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = k;
        g.fillRect(x - r, z - r, r * 2, r * 2);
      }
      // skis went down here
      for (const o of [-0.09, 0.09]) {
        g.strokeStyle = 'rgba(70,124,204,.5)';
        g.lineWidth = 0.055;
        g.beginPath();
        for (let z = 3.6; z > -1.2; z -= 0.12) g.lineTo(-0.7 + o + Math.sin(z * 1.9) * 0.5, z);
        g.stroke();
      }
      // the frozen pool
      const d = c.def.ice![0] as unknown as { a: [number, number]; b: [number, number]; r: number };
      const pill = (grow: number) => {
        g.beginPath();
        g.moveTo(d.a[0], d.a[1]);
        g.lineTo(d.b[0], d.b[1]);
        g.lineCap = 'round';
        g.lineWidth = (d.r + grow) * 2;
        g.stroke();
      };
      g.strokeStyle = '#ffffff';
      pill(0.07);
      g.strokeStyle = '#4fb0f0';
      pill(0);
      g.strokeStyle = '#7fd2ff';
      pill(-0.16);
      g.strokeStyle = 'rgba(255,255,255,.85)';
      g.lineWidth = 0.03;
      for (const [x, z, a, l] of [[-0.5, -2.1, 0.5, 0.8], [0.4, -2.4, 2.4, 0.7], [0.1, -1.75, 1.2, 0.5], [0.9, -2.1, 0.9, 0.5]]) {
        g.beginPath();
        g.moveTo(x, z);
        g.lineTo(x + Math.cos(a) * l * 0.5, z + Math.sin(a) * l * 0.5);
        g.lineTo(x + Math.cos(a + 0.5) * l, z + Math.sin(a + 0.5) * l * 0.9);
        g.stroke();
      }
      for (const [x, z] of [[-0.45, -2.35], [0.75, -1.9]]) {
        g.fillStyle = 'rgba(255,255,255,.55)';
        g.beginPath();
        g.ellipse(x, z, 0.26, 0.06, -0.5, 0, TAU);
        g.fill();
      }
      specks(g, c, rnd, 700, ['#ffffff', 'rgba(255,255,255,.7)'], 0.008, 0.02);
    },
    side: { out: (t) => 0.2 + t * 0.35, colors: ['#ffffff', '#d5e8fc', '#a9c9f4'] },
  },
  rim: { r: 0.24, lift: 0.04, color: '#ffffff', wob: (i, x, z) => 0.88 + 0.16 * Math.sin(i * 0.62) + 0.12 * Math.sin(i * 0.27 + x * 2 + z), mat: { rough: 0.9, rim: 0.12 } },
  ball: '#ff2f55',
  flag: '#ff3f5f',
  tee: ['#e8375a', '#ffffff'],
  wall: 0.05,
  dust: '#ffffff',
  hero: [0, 2.3, -6.6],
  build(s) {
    const { c, rnd } = s;
    // gates like on a real slope
    s.group.add(
      model((b) =>
        along(c, 1.35, (x, y, z, a, i) => {
          const col = i % 2 ? '#2f6ff0' : '#ff3352';
          for (let k = 0; k < 4; k++) b.cyl(0.035, 0.035, 0.2, { x, y: y + 0.22 + k * 0.2, z, color: k % 2 ? '#ffffff' : col, finish: 'gloss', seg: 10 });
          b.box(0.3, 0.2, 0.02, { x: x + Math.cos(a) * 0.15, y: y + 0.84, z: z - Math.sin(a) * 0.15, ry: a, color: col, top: pale(col, 0.25), r: 0.01, finish: 'satin' });
          b.sphere(0.05, { x, y: y + 0.98, z, color: '#ffffff', finish: 'gloss', seg: 10 });
        }),
      ),
    );
    s.add(cabin(), -1.45, -0.55, -6.55, 0.28, 0.86);
    s.take(-1.45, -6.55, 1.6);
    // smoke out of the chimney
    const puffs = Array.from({ length: 5 }, () => s.add(model((b) => b.sphere(0.24, { color: '#e9f0fb', top: '#ffffff', finish: 'satin', seg: 12 }))));
    s.tick((t) =>
      puffs.forEach((p, i) => {
        const u = (t * 0.16 + i / 5) % 1;
        p.position.set(-0.98 + u * 0.9 + Math.sin(t + i) * 0.08, 2.15 + u * 1.9, -6.95);
        p.scale.setScalar(Math.sin(u * PI) * (0.5 + u * 1.3) + 0.01);
      }),
    );
    // mountains far away
    s.group.add(
      model((b) => {
        for (const [x, z, h] of [[-13, -20, 9], [-5, -23, 12], [5, -21, 10], [13, -19, 8], [20, -14, 7], [-20, -13, 7]]) {
          b.cone(h * 0.72, h, { x, y: h / 2 - 1, z, color: '#6f97d8', top: '#a9c6f4', seg: 7 });
          b.cone(h * 0.37, h * 0.5, { x, y: h * 0.75 - 0.98, z, color: '#ffffff', seg: 7 });
        }
      }),
    );
    for (const o of s.scatter(3, 0.5, () => shaded(snowman()), { gap: 0.5 })) o.scale.setScalar(0.85);
    s.scatter(15, 0.5, (i) => {
      const g = shaded(pine(1.25 + ((i * 7) % 5) * 0.24));
      return g;
    });
    s.scatter(3, 0.34, (i) =>
      shaded(
        model((b) => {
          const col = ['#ff4f78', '#8d5cf0', '#ffb52e'][i];
          b.box(0.46, 0.4, 0.46, { y: 0.2, color: dark(col, 0.1), top: col, r: 0.04, finish: 'satin' });
          for (const r of [0, PI / 2]) b.box(0.1, 0.41, 0.48, { y: 0.2, ry: r, color: '#fff6d8', r: 0.01, finish: 'gloss' });
          for (const k of [-1, 1]) b.torus(0.09, 0.03, { x: k * 0.08, y: 0.47, rz: k * 0.5, color: '#fff6d8', finish: 'gloss', seg: 14 });
        }),
      ),
    );
    s.group.add(drift(c, s.time, { n: 320, colors: ['#ffffff'], size: 0.15, speed: -0.55, sway: 0.5, high: 6, low: -0.4 }));
  },
  seat: () =>
    model((b) => {
      // a wooden sledge with a blanket
      for (const x of [-0.5, 0.5]) {
        b.tube([V(x, -0.43, 0.75), V(x, -0.43, -0.5), V(x, -0.34, -0.85), V(x, -0.08, -1.0), V(x, 0.1, -0.85)], 0.05, { color: '#c22f45', top: '#ff6b78', finish: 'gloss', seg: 26 });
        for (const z of [-0.45, 0.45]) b.cyl(0.045, 0.045, 0.28, { x, y: -0.28, z, color: '#a8683a', seg: 8 });
      }
      for (let i = -3; i <= 3; i++) b.box(0.17, 0.07, 1.5, { x: i * 0.185, y: -0.12, color: '#b87442', top: '#eab57a', r: 0.03, finish: 'satin' });
      b.sphere(0.66, { y: -0.07, sy: 0.13, color: '#2f5fd0', top: '#7fa5ff', finish: 'fabric', seg: 28 });
    }),
  spool: (r) => {
    const g = shaded(pine(r * 5.2, 0.8, '#1b8a63'));
    return g;
  },
};

/* ================= 4. the pinball machine ================= */

const NEON = ['#ff2fa0', '#22e6ff', '#ffe23d', '#7cff5a', '#ff8a2b', '#b56bff', '#ff4f5e'];
function neonArt(g: CanvasRenderingContext2D, c: Course, bright: boolean) {
  const draw = (col: string, w: number, f: () => void) => {
    for (const [k, a] of bright ? [[5, 0.13], [2.6, 0.25], [1, 1]] : [[1, 0.9]]) {
      g.globalAlpha = a;
      g.strokeStyle = col;
      g.lineWidth = w * k;
      g.beginPath();
      f();
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  g.lineJoin = g.lineCap = 'round';
  for (const [o, col] of [[-0.24, '#22e6ff'], [-0.36, '#ff2fa0']] as const) {
    draw(col, 0.03, () => {
      for (const l of c.loops) {
        l.forEach((p, i) => (i ? g.lineTo(p.x - p.nx * o, p.z - p.nz * o) : g.moveTo(p.x - p.nx * o, p.z - p.nz * o)));
        g.closePath();
      }
    });
  }
  // rings around the bumpers
  c.def.buttons!.forEach(([x, z, r = 0.34], i) => draw(NEON[i % 7], 0.03, () => void g.arc(x, z, r + 0.15, 0, TAU)));
  // a big star around the basket
  const [hx, hz] = c.def.hole;
  draw('#ffe23d', 0.035, () => {
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * TAU - PI / 2;
      const r = i % 2 ? 0.58 : 0.86;
      g.lineTo(hx + Math.cos(a) * r, hz + Math.sin(a) * r);
    }
    g.closePath();
  });
  // arrows up the lane
  for (let i = 0; i < 4; i++) {
    const z = 3.75 - i * 0.44;
    draw(mix('#ff2fa0', '#22e6ff', i / 3), 0.06, () => {
      g.moveTo(-0.26, z + 0.15);
      g.lineTo(0, z - 0.05);
      g.lineTo(0.26, z + 0.15);
    });
  }
  // lamps along the sides
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 1]) {
      g.fillStyle = NEON[(i + (s > 0 ? 3 : 0)) % 7];
      g.globalAlpha = bright ? 0.95 : 1;
      g.beginPath();
      g.arc(s * 2.2, 0.5 - i * 0.33, 0.055, 0, TAU);
      g.fill();
    }
  g.globalAlpha = 1;
}
function cabinet(col: string, seed: number) {
  const g = new THREE.Group();
  g.add(
    shaded(
      model((b) => {
        const body = { color: dark(col, 0.72), top: dark(col, 0.35), finish: 'gloss' } as const;
        b.box(0.9, 0.95, 0.8, { y: 0.475, ...body, r: 0.05 });
        b.box(0.9, 0.95, 0.5, { y: 1.35, z: -0.15, ...body, r: 0.05 });
        b.box(0.9, 0.12, 0.42, { y: 0.97, z: 0.25, rx: 0.2, color: '#1b1438', r: 0.03, finish: 'gloss' });
        b.box(0.94, 0.3, 0.64, { y: 1.9, z: -0.08, ...body, r: 0.05 });
        b.cyl(0.018, 0.018, 0.16, { x: -0.22, y: 1.1, z: 0.28, color: '#cfd6ee', finish: 'metal', seg: 8 });
        b.sphere(0.06, { x: -0.22, y: 1.2, z: 0.28, color: '#ff3352', top: '#ff9aa6', finish: 'gloss', seg: 14 });
        for (let i = 0; i < 3; i++) b.cyl(0.045, 0.045, 0.05, { x: 0.05 + i * 0.13, y: 1.05 - (i % 2) * 0.01, z: 0.28, color: NEON[i + 1], finish: 'gloss', seg: 12 });
      }),
    ),
  );
  // a little game is playing on it
  const [cv, q] = canvas(96, 88);
  q.fillStyle = '#0b0630';
  q.fillRect(0, 0, 96, 88);
  const rnd = mulberry32(seed);
  const ghost = ['.####.', '######', '#.##.#', '######', '######', '#.##.#'];
  for (let k = 0; k < 4; k++) {
    q.fillStyle = NEON[(k + seed) % 7];
    ghost.forEach((r, y) => [...r].forEach((p, x) => p === '#' && q.fillRect(8 + (k % 4) * 21 + x * 2.6, 14 + (k % 2) * 24 + y * 2.8, 2.7, 2.9)));
  }
  q.fillStyle = '#ffffff';
  for (let i = 0; i < 22; i++) q.fillRect(Math.floor(rnd() * 32) * 3, Math.floor(rnd() * 28) * 3, 1.6, 1.6);
  q.fillStyle = '#ffe23d';
  q.fillRect(40, 74, 16, 5);
  q.fillRect(46, 69, 4, 5);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.62), new THREE.MeshBasicMaterial({ map: texture(cv, false), toneMapped: false }));
  screen.position.set(0, 1.39, 0.115);
  screen.rotation.x = -0.12;
  const sign = unlit(model((b) => { b.box(0.8, 0.2, 0.02, { y: 1.9, z: 0.25, color: col, top: pale(col, 0.5), r: 0.03 }); for (const x of [-0.46, 0.46]) b.box(0.03, 1.8, 0.03, { x, y: 1.05, z: 0.1, color: col, r: 0.01 }); }));
  g.add(screen, sign, glow(col, 2.2, V(0, 1.4, 0.5), 0.35));
  return g;
}
const neonFlash: number[] = [];
const neonCaps: THREE.Mesh[] = [];
const neon: Theme = {
  music: 'dw1',
  sky: { top: '#07021f', horizon: '#3a0c6e', glsl: 'vec2 st=floor(s*34.); k+=step(.995,hash(st))*(.5+.5*sin(t*2.+hash(st+3.)*40.)); k+=vec3(1.,.1,.6)*pow(1.-h,9.)*.5*smoothstep(.0,.1,h);' },
  light: { key: '#cfc4ff', power: 1.25, from: [-4, 11, 4], up: '#8f7bff', down: '#b3208f', soft: 1.25, fill: '#26d9ff', rim: '#ff3fb0', env: 0.4 },
  ground: {
    y: -0.7,
    colors: ['#0c0433', '#ff2fa8', '#1fdcff', '#5a1fd0'],
    from: 8,
    glsl: `vec3 k=mix(a,e*.34,smoothstep(7.,1.,d)); vec2 q=p*.8; q.y-=t*.35; vec2 f=abs(fract(q)-.5); vec2 w=vec2(.018);
float ln=max(smoothstep(.5-w.x*2.2,.5,f.x),smoothstep(.5-w.y*2.2,.5,f.y)); float gw=max(smoothstep(.3,.5,f.x),smoothstep(.3,.5,f.y)); vec3 gc=mix(b,c,smoothstep(-5.,5.,p.y+sin(t*.4)*3.));
k+=gc*(ln*.85+gw*gw*.13); float ring=sin(d*4.5-t*3.2); k+=mix(c,b,.5+.5*sin(d+t))*smoothstep(.82,1.,ring)*smoothstep(4.5,.3,d)*.55;
k+=b*exp(-max(d,0.)*2.1)*.75; return k;`,
  },
  land: {
    edge: 0.2,
    mat: { rough: 0.5, rim: 0.1 },
    paint(g, c) {
      const k = g.createLinearGradient(0, c.box.z0, 0, c.box.z1);
      k.addColorStop(0, '#5b2bb8');
      k.addColorStop(0.45, '#35238f');
      k.addColorStop(1, '#4d1f9c');
      g.fillStyle = k;
      g.fillRect(c.box.x0 - 1, c.box.z0 - 1, 9, 14);
      const rnd = mulberry32(31);
      // triangles and squiggles from the eighties
      for (let i = 0; i < 46; i++) {
        const x = lerp(c.box.x0, c.box.x1, rnd());
        const z = lerp(c.box.z0, c.box.z1, rnd());
        g.strokeStyle = g.fillStyle = mix(NEON[i % 7], '#35238f', 0.62);
        g.lineWidth = 0.035;
        g.beginPath();
        if (i % 3 === 0) {
          g.moveTo(x, z - 0.12);
          g.lineTo(x + 0.11, z + 0.08);
          g.lineTo(x - 0.11, z + 0.08);
          g.closePath();
          g.stroke();
        } else if (i % 3 === 1) {
          for (let a = 0; a < 7; a++) g.lineTo(x + a * 0.06, z + (a % 2) * 0.08);
          g.stroke();
        } else {
          g.arc(x, z, 0.05, 0, TAU);
          g.fill();
        }
      }
      neonArt(g, c, false);
      letters(g, 'TILT', 0, 1.75, 0.34, '#ffffff');
    },
    lit: (g, c) => {
      neonArt(g, c, true);
      letters(g, 'TILT', 0, 1.75, 0.34, '#ff6fc4');
    },
    litStrength: 0.8,
    side: { out: (t) => 0.2 - t * 0.05, colors: ['#3b1f96', '#1a0d52', '#5a1690'], mat: { rough: 0.4 } },
  },
  rim: {
    r: 0.13,
    lift: 0.1,
    long: 2.4,
    unlit: true,
    paint(g) {
      const k = g.createLinearGradient(0, 0, 128, 0);
      for (const [o, col] of [[0, '#ff3aa8'], [0.25, '#ff9ad6'], [0.5, '#2fe6ff'], [0.75, '#b9a0ff'], [1, '#ff3aa8']] as const) k.addColorStop(o, col);
      g.fillStyle = k;
      g.fillRect(0, 0, 128, 128);
      const w = g.createLinearGradient(0, 0, 0, 128);
      w.addColorStop(0, 'rgba(255,255,255,0)');
      w.addColorStop(0.27, 'rgba(255,255,255,.85)');
      w.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.fillStyle = w;
      g.fillRect(0, 0, 128, 128);
    },
  },
  ball: '#ffe62e',
  flag: '#ff2fa0',
  basket: ['#7a2fe0', '#4fe6ff', '#ff3fa8'],
  tee: ['#22d6ff', '#ffffff'],
  wall: 0.9,
  dust: '#9ff4ff',
  hero: [0, 1.9, -5.6],
  build(s) {
    const { c } = s;
    neonFlash.length = 0;
    neonCaps.length = 0;
    s.group.add(halo(c, '#ff3fb0', 0.75, 0.9, 0.55), halo(c, '#2fdcff', 0.35, 0.4, 0.4, 0.05));
    // the sign
    const [cv, g] = canvas(1024, 320);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 200px "Baloo 2", system-ui, sans-serif';
    for (const [b, a, w, col] of [[40, 1, 26, '#ff2fa0'], [16, 1, 16, '#ff2fa0'], [0, 1, 12, '#ffd6ef']] as const) {
      g.shadowColor = '#ff2fa0';
      g.shadowBlur = b;
      g.globalAlpha = a;
      g.strokeStyle = col;
      g.lineWidth = w;
      g.lineJoin = 'round';
      g.strokeText('PINBALL', 512, 150);
    }
    g.shadowBlur = 24;
    g.shadowColor = '#22e6ff';
    g.strokeStyle = '#c9faff';
    g.lineWidth = 9;
    g.beginPath();
    g.roundRect(60, 24, 904, 260, 80);
    g.stroke();
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.69), new THREE.MeshBasicMaterial({ map: texture(cv, false), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.add(sign, 0, 0.55, -5.75);
    sign.rotation.x = -0.45;
    s.tick((t) => ((sign.material as THREE.MeshBasicMaterial).opacity = 0.9 + 0.1 * Math.sin(t * 30) * (Math.sin(t * 0.9) > 0.93 ? 4 : 0.2)));
    s.take(0, -6, 2.4);
    [[-3.5, -3.2, 0.5], [3.5, -3.2, -0.5], [-2.35, 3.5, 0.55], [-3.7, 0.4, 0.75], [3.7, 0.4, -0.75]].forEach(([x, z, a], i) => {
      s.add(cabinet(NEON[[1, 0, 2, 5, 3][i]], i + 1), x, -0.7, z, a);
      s.take(x, z, 0.75);
    });
    // coins, hearts and ghosts of blocks
    const pix = (rows: string[], col: string) =>
      model((b) => rows.forEach((r, y) => [...r].forEach((p, x) => p !== '.' && b.box(0.115, 0.115, 0.16, { x: (x - (r.length - 1) / 2) * 0.115, y: (rows.length - y) * 0.115, color: p === 'o' ? '#ffffff' : dark(col, 0.12), top: p === 'o' ? '#ffffff' : col, r: 0.012, finish: 'gloss' }))));
    const ART = [
      ['..###..', '.#####.', '#oo#oo#', '#oo#oo#', '#######', '#######', '#.#.#.#'],
      ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
      ['..###..', '.#o####', '.#o####', '.#o####', '.#o####', '..###..'],
    ];
    const things = s.scatter(9, 0.5, (i) => {
      const g2 = new THREE.Group();
      const m = shaded(pix(ART[i % 3], [NEON[1], NEON[0], NEON[2]][i % 3]));
      g2.add(m, pool(NEON[[1, 0, 2][i % 3]], 1.7, 0, 0.03, 0, 0.5));
      return g2;
    });
    s.tick((t) => things.forEach((o, i) => { const m = o.children[0]; m.position.y = 0.22 + Math.sin(t * 2 + i) * 0.1; if (i % 3 === 2) m.rotation.y = t * 2 + i; }));
    s.group.add(drift(c, s.time, { n: 110, colors: ['#ff5fc0', '#4fe9ff', '#ffe66a'], size: 0.13, speed: 0.4, add: true, high: 4, low: -0.6 }));
    s.tick((_t, dt) => neonCaps.forEach((m, i) => { neonFlash[i] = Math.max(0, neonFlash[i] - dt * 3.2); (m.material as THREE.MeshBasicMaterial).color.setScalar(1 + neonFlash[i] * 1.1); }));
  },
  seat: (s) => {
    const g = new THREE.Group();
    g.add(
      model((b) => {
        b.cyl(0.5, 0.62, 0.12, { y: -0.63, color: '#b9c0e0', top: '#ffffff', finish: 'metal', seg: 30 });
        b.cyl(0.13, 0.13, 0.5, { y: -0.36, color: '#8f98c4', finish: 'metal', seg: 16 });
        b.cyl(0.86, 0.82, 0.2, { y: -0.14, color: '#7a1fd0', top: '#b65cff', finish: 'gloss', seg: 36 });
        b.sphere(0.84, { y: -0.05, sy: 0.14, color: '#ff2fa0', top: '#ff8fd0', finish: 'gloss', seg: 32 });
      }),
      unlit(model((b) => b.torus(0.87, 0.045, { y: -0.14, rx: PI / 2, color: '#35e8ff', seg: 44 }))),
      pool('#35e8ff', 3.2, 0, -0.66, 0, 0.5),
    );
    void s;
    return g;
  },
  button(r, i) {
    const col = NEON[i % 7];
    const g = new THREE.Group();
    g.add(
      shaded(
        model((b) => {
          b.cyl(r * 0.74, r * 0.86, 0.3, { y: 0.15, color: '#1a1147', top: '#4d3bb0', finish: 'gloss', seg: 30 });
          b.cyl(r * 1.04, r * 0.96, 0.08, { y: 0.34, color: '#e6ebff', top: '#ffffff', finish: 'metal', seg: 34 });
        }),
      ),
    );
    const cap = unlit(
      model((b) => {
        b.torus(r * 0.93, 0.055, { y: 0.17, rx: PI / 2, color: col, seg: 36 });
        b.sphere(r * 0.98, { y: 0.37, sy: 0.34, theta: [0, PI / 2], color: dark(col, 0.1), top: pale(col, 0.25), seg: 30 });
        const q = new THREE.Shape();
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * TAU + PI / 2;
          const w = (k % 2 ? 0.28 : 0.6) * r;
          if (k) q.lineTo(Math.cos(a) * w, Math.sin(a) * w);
          else q.moveTo(Math.cos(a) * w, Math.sin(a) * w);
        }
        b.shape(q, 0.03, { y: 0.37 + r * 0.33, rx: -PI / 2, color: '#ffffff', bevel: 0.005 });
      }),
    );
    cap.traverse((o) => (o as THREE.Mesh).isMesh && neonCaps.push(o as THREE.Mesh));
    neonFlash.push(0);
    g.add(cap, pool(col, r * 5.4, 0, 0.03, 0, 0.55));
    return g;
  },
  hit: (what, i) => void (what === 'button' && (neonFlash[i] = 1)),
};

/* ================= 5. islands in the sky ================= */

const RAINBOW = ['#ff4f6a', '#ff9a3c', '#ffe14d', '#5fdc6a', '#3fb9ff', '#8f6bff'];
const puff = (b: B, x: number, y: number, z: number, s: number, rnd: () => number, n = 7) => {
  for (let i = 0; i < n; i++) b.sphere(s * (0.55 + rnd() * 0.4), { x: x + (rnd() - 0.5) * s * 2.3, y: y + rnd() * s * 0.42, z: z + (rnd() - 0.5) * s * 1.2, sy: 0.8, color: '#dfe6ff', top: '#ffffff', finish: 'satin', seg: 14 });
};
function balloon(a: string, b2: string) {
  return model((b) => {
    for (let i = 0; i < 12; i++) b.lathe([[0.16, -0.95], [0.42, -0.62], [0.72, -0.12], [0.8, 0.28], [0.66, 0.66], [0.34, 0.88], [0, 0.95]], { ry: (i / 12) * TAU, color: dark(i % 2 ? b2 : a, 0.05), top: pale(i % 2 ? b2 : a, 0.18), finish: 'satin', seg: 1 });
    b.within(1, [0, 0, 0], () => {});
    b.box(0.3, 0.24, 0.3, { y: -1.45, color: '#a8683a', top: '#e5ad6c', r: 0.05, finish: 'satin' });
    for (const x of [-0.13, 0.13]) for (const z of [-0.13, 0.13]) b.cyl(0.01, 0.01, 0.42, { x, y: -1.14, z, color: '#8a5a34', seg: 6 });
    b.torus(0.17, 0.03, { y: -0.95, rx: PI / 2, color: b2, finish: 'satin', seg: 18 });
  });
}
/** one balloon as a whole lathe with stripes in its colours */
function stripedBalloon(cols: string[]) {
  const [cv, g] = canvas(240, 16);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = cols[i % cols.length];
    g.fillRect(i * 20, 0, 20, 16);
  }
  const prof = [[0.16, -0.95], [0.42, -0.62], [0.72, -0.12], [0.81, 0.28], [0.68, 0.66], [0.36, 0.89], [0.001, 0.96]].map(([r, y]) => new THREE.Vector2(r, y));
  const curve = new THREE.SplineCurve(prof).getPoints(22);
  const m = new THREE.Mesh(new THREE.LatheGeometry(curve, 36), new THREE.MeshLambertMaterial({ map: texture(cv), emissive: '#ffffff', emissiveMap: texture(cv), emissiveIntensity: 0.25 }));
  m.castShadow = true;
  const g2 = new THREE.Group();
  g2.add(
    m,
    shaded(
      model((b) => {
        b.box(0.3, 0.24, 0.3, { y: -1.45, color: '#a8683a', top: '#e5ad6c', r: 0.05, finish: 'satin' });
        for (const x of [-0.13, 0.13]) for (const z of [-0.13, 0.13]) b.cyl(0.01, 0.01, 0.42, { x, y: -1.14, z, color: '#8a5a34', seg: 6 });
        b.torus(0.17, 0.03, { y: -0.95, rx: PI / 2, color: cols[0], finish: 'satin', seg: 18 });
      }),
    ),
  );
  return g2;
}
void balloon;
const sky: Theme = {
  music: 'dj3',
  sky: { top: '#3c95f2', horizon: '#ffdcec', glsl: 'float cl=smoothstep(.45,.75,fbm(s*vec2(1.1,2.2)+t*.02)); k=mix(k,vec3(1.),cl*.85*smoothstep(.02,.2,h));' },
  light: { key: '#fff2d6', power: 2.35, from: [-5, 10, 4], up: '#eaf5ff', down: '#ffc9e2', soft: 1.4, fill: '#b8d6ff', rim: '#ffe0f0', env: 0.5 },
  ground: {
    y: -4.6,
    colors: ['#58b2f7', '#ffffff', '#ffd3e8', '#cfe0ff'],
    from: 12,
    glsl: `vec2 q=p*.2+vec2(t*.022,t*.008); float n=fbm(q+fbm(q*1.7)*.55); float n2=fbm(q+vec2(.07,.055)+fbm(q*1.7)*.55);
float cl=smoothstep(.36,.6,n); vec3 sea=mix(a,a*1.1+.05,noise(p*.3)); vec3 body=mix(b,e,smoothstep(-.02,.09,n2-n)); body=mix(body,c,smoothstep(.55,.8,n)*.55);
return mix(sea,body,cl)+smoothstep(.62,.85,n)*.06;`,
  },
  land: {
    edge: 0.16,
    paint(g, c) {
      const rnd = mulberry32(15);
      fillAll(g, c, '#7edb5f');
      for (let j = -14; j < 14; j++)
        for (let i = -8; i < 8; i++)
          if ((i + j) % 2) {
            g.fillStyle = '#95ea70';
            g.fillRect(i * 0.66, j * 0.66, 0.66, 0.66);
          }
      for (let i = 0; i < 2600; i++) {
        g.strokeStyle = rnd() > 0.5 ? 'rgba(200,255,150,.45)' : 'rgba(40,140,60,.22)';
        g.lineWidth = 0.014;
        const x = lerp(c.box.x0, c.box.x1, rnd());
        const z = lerp(c.box.z0, c.box.z1, rnd());
        g.beginPath();
        g.moveTo(x, z);
        g.lineTo(x + (rnd() - 0.5) * 0.05, z - 0.07);
        g.stroke();
      }
      const petals = ['#ffffff', '#ff8fc0', '#ffe14d', '#c79bff', '#ff8a6a'];
      for (let i = 0; i < 95; i++) {
        const x = lerp(c.box.x0, c.box.x1, rnd());
        const z = lerp(c.box.z0, c.box.z1, rnd());
        // (most of them near the edge)
        if (c.field(x, z) < -0.75 && rnd() > 0.2) continue;
        const s = 0.035 + rnd() * 0.025;
        g.fillStyle = petals[i % 5];
        for (let k = 0; k < 5; k++) {
          g.beginPath();
          g.arc(x + Math.cos(k * 1.257) * s, z + Math.sin(k * 1.257) * s, s * 0.72, 0, TAU);
          g.fill();
        }
        g.fillStyle = petals[i % 5] === '#ffe14d' ? '#ff9a3c' : '#ffd23d';
        g.beginPath();
        g.arc(x, z, s * 0.55, 0, TAU);
        g.fill();
      }
    },
    side: {
      // grass, earth, and then rock that gets narrower
      out: (t, p) => 0.2 - smooth(t, 0.1, 1) * 0.95 + (t > 0.12 ? Math.sin(p.x * 5.1 + p.z * 4.3 + t * 7) * 0.09 * Math.min(1, t * 2) : 0),
      colors: ['#5fc24a', '#a8744a', '#8d5f5a', '#8b7fb0', '#7f86c8', '#9aa4e6'],
      rows: 12,
    },
  },
  rim: { r: 0.17, lift: 0.1, color: '#4fb648', wob: (i) => 0.92 + 0.14 * Math.sin(i * 1.35) + 0.07 * Math.sin(i * 0.5), mat: { rough: 0.95, rim: 0.12 } },
  ball: '#ff3f8f',
  flag: '#8f5bff',
  tee: ['#fff6e6', '#ff6fa8'],
  wall: 0.15,
  dust: '#ffffff',
  hero: [0, 2.6, -6.6],
  build(s) {
    const { c, rnd } = s;
    // flowers in the hedge
    const petals = ['#ff8fc0', '#ffffff', '#ffe14d', '#c79bff', '#ff8a6a'];
    s.group.add(
      shaded(
        model((b) =>
          along(c, 0.33, (x, y, z, _a, i) => {
            b.sphere(0.13, { x: x + (rnd() - 0.5) * 0.1, y: y + 0.16, z: z + (rnd() - 0.5) * 0.1, color: '#3f9f43', top: '#8be36a', finish: 'fabric', seg: 9 });
            if (i % 2) return;
            const col = petals[(i / 2) % 5];
            for (let k = 0; k < 5; k++) b.sphere(0.045, { x: x + Math.cos(k * 1.257) * 0.06, y: y + 0.3, z: z + Math.sin(k * 1.257) * 0.06, sy: 0.6, color: col, finish: 'satin', seg: 7 });
            b.sphere(0.036, { x, y: y + 0.325, z, color: '#ffc62e', finish: 'satin', seg: 7 });
          }, 0.15),
        ),
      ),
    );
    // the big rainbow, with its feet in the clouds
    const arc = model((b) => RAINBOW.forEach((col, i) => b.torus(3.5 - i * 0.2, 0.105, { arc: PI, color: col, top: pale(col, 0.2), finish: 'satin', seg: 50 })));
    unlit(arc, 0.94);
    s.add(arc, 0.1, -0.9, -7.6);
    s.group.add(
      shaded(
        model((b) => {
          for (const x of [-3.0, 3.2]) puff(b, x, -1.1, -7.2, 0.85, rnd, 9);
          // clouds that hang on to the islands
          for (const [x, z, k] of [[-2.9, -4.9, 0.5], [2.95, -2.4, 0.42], [-1.75, 4.9, 0.4], [1.7, 1.2, 0.36], [-1.7, 1.9, 0.32]]) puff(b, x, -0.85, z, k, rnd, 6);
        }),
      ),
    );
    // balloons
    ([[-2.75, 0.9, 1.5, 0.9, ['#ff4f6a', '#ffffff']], [2.9, 0.6, 3.7, 1.0, ['#3fb9ff', '#ffe14d', '#3fb9ff', '#ffffff']], [3.3, 0.2, -6.3, 0.8, ['#8f5bff', '#ff8fc0']], [-2.9, -0.9, 4.0, 0.75, ['#ffb52e', '#ff6f4f']]] as [number, number, number, number, string[]][]).forEach(([x, y, z, k, cols], i) => {
      const o = s.add(stripedBalloon(cols), x, y, z, i, k);
      s.take(x, z, 0.9);
      s.tick((t) => {
        o.position.y = y + Math.sin(t * 0.7 + i * 2) * 0.16;
        o.rotation.y = i + t * 0.12;
        o.rotation.z = Math.sin(t * 0.8 + i) * 0.03;
      });
    });
    // small islands with a tree
    for (const [x, y, z, k] of [[-2.75, -0.9, -1.2, 0.7], [2.9, -1.3, 0.7, 0.6]]) {
      const o = s.add(
        shaded(
          model((b) => {
            b.sphere(0.9, { sy: 0.28, color: '#5fc24a', top: '#a3f07c', finish: 'fabric', seg: 22 });
            b.cone(0.82, 1.3, { y: -0.66, rx: PI, color: '#9aa4e6', top: '#9d6a4c', finish: 'satin', seg: 9 });
            b.cyl(0.08, 0.11, 0.7, { y: 0.5, color: '#8a5a3a', top: '#b9804f', seg: 10 });
            for (const [a, h, c2, r] of [[0, 1.15, 0, 0.42], [-0.28, 0.95, 0.1, 0.3], [0.28, 0.98, -0.05, 0.31], [0.05, 0.95, 0.28, 0.28]]) b.sphere(r, { x: a, y: h, z: c2, color: '#ff8fc0', top: '#ffd0e6', finish: 'fabric', seg: 14 });
          }),
        ),
        x, y, z, 0, k,
      );
      s.take(x, z, 0.75);
      s.tick((t) => (o.position.y = y + Math.sin(t * 0.6 + x) * 0.1));
    }
    s.group.add(drift(c, s.time, { n: 70, colors: ['#ffffff', '#ffd6ea', '#fff3b0'], size: 0.14, speed: 0.22, sway: 0.8, high: 4, low: -2 }));
  },
  seat: (s) =>
    model((b) => {
      puff(b, 0, -0.62, 0, 0.72, s.rnd, 9);
      b.sphere(0.95, { y: -0.3, sy: 0.33, color: '#e4eaff', top: '#ffffff', finish: 'satin', seg: 28 });
    }),
  spool: (r) => {
    const g = shaded(
      model((b) => {
        // a toadstool
        b.cyl(r * 0.55, r * 0.75, 0.42, { y: 0.21, color: '#f2dcc2', top: '#fffaf0', finish: 'satin', seg: 18 });
        b.sphere(r * 1.3, { y: 0.4, sy: 0.72, theta: [0, PI / 2], color: '#e3273f', top: '#ff6a6a', finish: 'gloss', seg: 26 });
        for (let i = 0; i < 7; i++) b.sphere(r * 0.2, { x: Math.cos(i * 0.9) * r * (i ? 0.85 : 0), y: 0.4 + r * (i ? 0.66 : 0.9), z: Math.sin(i * 0.9) * r * (i ? 0.85 : 0), sy: 0.5, color: '#fff6ea', finish: 'satin', seg: 8 });
      }),
    );
    return g;
  },
  ribbon(g) {
    RAINBOW.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect((i * 128) / 6, 0, 128 / 6 + 1, 128);
    });
    g.strokeStyle = 'rgba(255,255,255,.95)';
    g.lineWidth = 17;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(32, 92);
    g.lineTo(64, 52);
    g.lineTo(96, 92);
    g.stroke();
  },
};

export const THEMES_A: Theme[] = [beach, london, snow, neon, sky];
export type { Site };
