/** Worlds 11 to 15: the bowling alley, the pirates, the mushroom wood, the record and the tulips. */
import * as THREE from 'three';
import { lerp, mulberry32 } from '../../core/util';
import { SoftMaterial } from '../../three/softMaterial';
import { TAU, V, along, dark, drift, fillAll, glow, halo, letters, mix, model, outline, pale, pool, shaded, specks, unlit } from './kit';
import { PI, catFace, plateau, shadedModel, sign, write, type B } from './props';
import type { Theme } from './theme';
import { palm } from './themesA';

/* ================= 11. the bowling alley ================= */

const NEON = ['#ff3fa8', '#35e0ff', '#ffe14d', '#9b6bff'];
function bowlingBall(b: B, x: number, y: number, z: number, r: number, col: string) {
  b.sphere(r, { x, y, z, color: dark(col, 0.25), top: pale(col, 0.2), finish: 'gloss', seg: 24 });
  for (const [a, c] of [[-0.3, 0.12], [0.05, 0.2], [-0.1, -0.16]]) b.sphere(r * 0.15, { x: x + a * r, y: y + r * 0.93, z: z + c * r + r * 0.18, sy: 0.3, color: '#150c26', seg: 8 });
}
function bowlingPin(h = 0.66) {
  const k = h / 0.66;
  return shadedModel((b) => {
    b.lathe([[0.001, 0], [0.075, 0], [0.088, 0.03], [0.135, 0.17], [0.142, 0.235], [0.118, 0.33], [0.066, 0.425], [0.06, 0.48], [0.083, 0.56], [0.077, 0.615], [0.045, 0.655], [0.001, 0.666]].map(([x, y]) => [x * k * 1.16, y * k]), { color: '#dfe2f2', top: '#ffffff', finish: 'gloss', seg: 26 });
    for (const y of [0.395, 0.445]) b.torus(0.072 * k * 1.1, 0.0135 * k, { y: y * k, rx: PI / 2, color: '#ff2f5e', finish: 'gloss', seg: 24 });
  });
}
const bowling: Theme = {
  music: 'dj3',
  sky: { top: '#12062e', horizon: '#4b1a86', glsl: 'vec2 g=abs(fract(s*vec2(1.,2.))-.5); k+=vec3(.5,.1,.6)*smoothstep(.47,.5,max(g.x,g.y))*.35;' },
  light: { key: '#ffe6f6', power: 1.7, from: [-4, 11, 5], up: '#c6a6ff', down: '#5a2a90', soft: 1.15, fill: '#58d8ff', rim: '#ff66c0', env: 0.6 },
  ground: {
    y: -0.35,
    colors: ['#2a1260', '#ff3fa8', '#35e0ff', '#ffe14d'],
    from: 10,
    // the carpet of every bowling alley
    glsl: `vec2 q=p*1.15; vec2 id=floor(q); vec2 f=fract(q)-.5; float h=hash(id); float ang=h*6.28; f=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*f;
vec3 k=a*(.82+.3*fbm(p*.6)); float m=0.; vec3 col=b;
if(h<.25){ m=smoothstep(.035,.015,abs(length(f)-.2)); col=c; }
else if(h<.5){ float z=abs(fract(f.x*4.)-.5)*.34; m=smoothstep(.035,.012,abs(f.y-z+.08))*step(abs(f.x),.36); col=e; }
else if(h<.75){ float tr=max(abs(f.x)*.87+f.y*.5,-f.y); m=smoothstep(.03,.01,abs(tr-.16)); col=b; }
else { m=smoothstep(.06,.04,min(length(f-vec2(.12,.1)),min(length(f+vec2(.16,.02)),length(f-vec2(-.02,-.18))))); col=c; }
k=mix(k,col,m*.85); vec2 g2=fract(q*2.7+.3)-.5; k+=vec3(.5,.35,.8)*smoothstep(.06,.03,length(g2))*.35*step(.6,hash(floor(q*2.7+.3)));
float gl=exp(-max(d,0.)*1.5); k+=mix(b,c,.5+.5*sin(p.y*.8+t))*gl*.5; k*=1.-.35*smoothstep(.5,0.,d-.1); return k;`,
  },
  land: {
    edge: 0.08,
    mat: { rough: 0.2, rim: 0.05 },
    paint(g, c) {
      const rnd = mulberry32(3);
      fillAll(g, c, '#e0a055');
      // polished boards
      for (let i = -16; i < 17; i++) {
        const x = i * 0.172;
        for (let z = c.box.z0 - rnd() * 2; z < c.box.z1 + 1; ) {
          const long = 1.6 + rnd() * 1.6;
          g.fillStyle = mix('#eeb46a', '#ffdda0', rnd());
          g.fillRect(x + 0.006, z + 0.006, 0.16, long - 0.012);
          g.strokeStyle = 'rgba(190,116,46,.28)';
          g.lineWidth = 0.012;
          for (let k = 0; k < 2; k++) {
            g.beginPath();
            const a = x + 0.04 + rnd() * 0.09;
            g.moveTo(a, z + 0.1);
            g.bezierCurveTo(a + 0.03, z + long * 0.3, a - 0.03, z + long * 0.6, a, z + long - 0.1);
            g.stroke();
          }
          z += long;
        }
      }
      // the arrows, the dots and the line you may not cross
      for (let i = -3; i <= 3; i++) {
        const [x, z] = [i * 0.32, 1.35 + Math.abs(i) * 0.3];
        g.fillStyle = '#c2264f';
        g.beginPath();
        g.moveTo(x, z - 0.2);
        g.lineTo(x + 0.085, z + 0.12);
        g.lineTo(x, z + 0.05);
        g.lineTo(x - 0.085, z + 0.12);
        g.fill();
        g.beginPath();
        g.arc(x, 2.9, 0.035, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#3c1a66';
      g.fillRect(-2, 3.72, 4, 0.09);
      // the place where the pins stand
      g.fillStyle = 'rgba(80,30,120,.16)';
      g.beginPath();
      g.moveTo(0, -0.35);
      g.lineTo(1.35, -2.75);
      g.lineTo(-1.35, -2.75);
      g.fill();
      letters(g, 'DUDLEY', 0, 0.35, 0.44, 'rgba(194,38,79,.85)');
      outline(g, c, -0.2);
      g.strokeStyle = '#7a2fd0';
      g.lineWidth = 0.05;
      g.stroke();
    },
    side: { out: (t) => 0.2 + t * 0.06, colors: ['#7a2fd0', '#3c1470', '#1d0b40'], rows: 3, mat: { rough: 0.3 } },
  },
  rim: {
    r: 0.14,
    lift: 0.12,
    long: 0.7,
    mat: { rough: 0.2, rim: 0.4 },
    paint(g) {
      const k = g.createLinearGradient(0, 0, 128, 0);
      k.addColorStop(0, '#5b2bd6');
      k.addColorStop(0.5, '#a24dff');
      k.addColorStop(1, '#5b2bd6');
      g.fillStyle = k;
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.fillRect(0, 26, 128, 7);
    },
  },
  ball: '#22d3c5',
  flag: '#ff3f7f',
  basket: ['#7a3fd0', '#d9b0ff', '#ffe14d'],
  tee: ['#ff3fa8', '#ffffff'],
  wall: 0.75,
  dust: '#ffe9c4',
  cheer: 'Strike!',
  hero: [0, 2.7, -7.0],
  build(s) {
    const { c } = s;
    // neon along both sides, in two colours
    const line = new THREE.Group();
    for (const l of c.loops) {
      const pts = l.filter((_, i) => i % 2 === 0).map((p) => V(p.x - p.nx * 0.14, c.height(p.x, p.z) + 0.285, p.z - p.nz * 0.14));
      line.add(unlit(model((b) => b.tube(pts, 0.032, { color: '#8ff4ff', top: '#e6ffff', closed: true, seg: 260 }))));
    }
    s.group.add(line, halo(c, '#ff4fd0', 0.45, 1.1, 0.5));
    // the wall behind the pins: a big sign, and the board with the score
    const wall = new THREE.Group();
    wall.add(
      shadedModel((b) => {
        b.box(8.4, 2.5, 0.5, { y: 1.15, z: -0.3, color: '#2a0f5c', top: '#5a25a8', r: 0.1, finish: 'satin' });
        for (const x of [-3.05, 3.05]) {
          b.box(0.5, 3.1, 0.62, { x, y: 1.45, color: '#ff3f8f', top: '#ff8fc4', r: 0.14, finish: 'gloss' });
          b.sphere(0.34, { x, y: 3.2, color: '#ffc62e', top: '#fff0a0', finish: 'metal', seg: 22 });
        }
        b.box(6.2, 0.16, 0.6, { y: 2.5, color: '#35c8f0', top: '#a8f4ff', r: 0.06, finish: 'gloss' });
      }),
    );
    const name = sign(5.4, 1.5, (g, W, H) => {
      g.shadowBlur = 26;
      for (const [fill, blur] of [['#ff3fa8', '#ff3fa8'], ['#fff0fa', '#ff8fd0']]) {
        g.shadowColor = blur;
        write(g, 'BOWLING', W * 0.56, H * 0.52, H * 0.66, fill, fill === '#ff3fa8' ? '#ff3fa8' : '', 0.14);
      }
      g.shadowColor = '#35e0ff';
      g.strokeStyle = '#8ff4ff';
      g.lineWidth = 9;
      g.beginPath();
      g.roundRect(18, 18, W - 36, H - 36, 46);
      g.stroke();
      catFace(g, W * 0.115, H * 0.56, H * 0.25, '#35e0ff', '#1b0a3c', '#35e0ff');
    });
    name.position.set(0, 1.15, 0.02);
    wall.add(name);
    const bulbs = [0, 1].map((k) => unlit(model((b) => { for (let i = k; i < 26; i += 2) b.sphere(0.075, { x: -2.9 + i * 0.232, y: 2.5, z: 0.32, color: k ? '#ff9ad8' : '#ffe27a', top: '#ffffff', seg: 10 }); })));
    wall.add(...bulbs);
    s.add(wall, 0.1, -0.35, -6.75);
    s.take(0.1, -6.75, 3);
    s.tick((t) => {
      bulbs.forEach((g, k) => (g.visible = Math.floor(t * 2.4) % 2 === k));
      (name.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * 31) * Math.sin(t * 2.3) > 0.93 ? 0.55 : 1;
    });
    // the balls come back here
    const rack = (x: number, z: number, turn: number, first: number) => {
      const g = new THREE.Group();
      g.add(
        shadedModel((b) => {
          b.box(0.95, 0.42, 2.5, { y: 0.21, color: '#341470', top: '#7a3fe0', r: 0.16, finish: 'gloss' });
          for (const k of [-0.3, 0.3]) b.box(0.08, 0.1, 2.3, { x: k, y: 0.45, color: '#d9dcf0', r: 0.03, finish: 'metal' });
          ['#ff4f6d', '#ffb52e', '#35c8f0', '#58d88a', '#c36bff'].forEach((_, i, all) => bowlingBall(b, 0, 0.66, -0.9 + i * 0.47, 0.235, all[(i + first) % 5]));
        }),
      );
      s.add(g, x, -0.35, z, turn);
      s.take(x, z - 0.6, 0.75);
      s.take(x, z + 0.6, 0.75);
    };
    rack(2.35, 2.7, -0.08, 0);
    rack(-2.4, 1.5, 0.1, 2);
    // tables with a milkshake and popcorn, and enormous pins
    for (const [x, z, k] of [[-2.55, 4.3, 0], [2.6, 5.3, 1], [3.5, -0.2, 2]] as const) {
      s.take(x, z, 0.7);
      s.add(
        shadedModel((b) => {
          b.cyl(0.58, 0.58, 0.09, { y: 0.72, color: '#e8eaff', top: '#ffffff', finish: 'gloss', seg: 32 });
          b.torus(0.58, 0.045, { y: 0.72, rx: PI / 2, color: NEON[k], finish: 'gloss', seg: 32 });
          b.cyl(0.08, 0.1, 0.7, { y: 0.36, color: '#c9cfe6', finish: 'metal', seg: 14 });
          b.cyl(0.36, 0.4, 0.07, { y: 0.04, color: '#c9cfe6', finish: 'metal', seg: 24 });
          // milkshake
          b.cyl(0.13, 0.085, 0.36, { x: -0.18, y: 0.95, color: ['#ff9ac4', '#c9a0ff', '#8fe0c8'][k], top: '#fff0f6', finish: 'gloss', seg: 18 });
          b.sphere(0.14, { x: -0.18, y: 1.16, sy: 0.8, color: '#ffffff', finish: 'gloss', seg: 14 });
          b.sphere(0.05, { x: -0.18, y: 1.3, color: '#f0233f', finish: 'gloss', seg: 10 });
          b.cyl(0.018, 0.018, 0.4, { x: -0.1, y: 1.25, rz: -0.25, color: '#ff3f6d', seg: 6 });
          // popcorn
          for (let i = 0; i < 10; i++) b.box(0.075, 0.34, 0.03, { x: 0.2 + Math.cos((i / 10) * TAU) * 0.14, y: 0.93, z: Math.sin((i / 10) * TAU) * 0.14, ry: -(i / 10) * TAU + PI / 2, color: i % 2 ? '#ffffff' : '#ff3f5e', r: 0.005 });
          for (let i = 0; i < 14; i++) b.sphere(0.062, { x: 0.2 + Math.cos(i * 2.4) * 0.1, y: 1.12 + (i % 4) * 0.025, z: Math.sin(i * 2.4) * 0.1, color: i % 3 ? '#fff2c0' : '#ffd977', seg: 7 });
        }),
        x,
        -0.35,
        z,
      );
    }
    for (const [x, z, h, a] of [[-3.45, -3.1, 2.2, 0.06], [3.5, -3.6, 2.4, -0.08]]) {
      s.take(x, z, 0.6);
      const o = s.add(bowlingPin(h), x, -0.35, z);
      s.tick((t) => (o.rotation.z = a + Math.sin(t * 1.3 + x) * 0.03));
    }
    s.scatter(7, 0.28, (i) => shadedModel((b) => bowlingBall(b, 0, 0.27, 0, 0.27, ['#ff4f9a', '#35c8f0', '#ffb52e', '#58d88a'][i % 4])), { gap: 0.6, far: 2 });
    for (const [x, z, col] of [[-3.2, 3, '#ff3fa8'], [3.2, 1, '#35e0ff'], [-3.2, -1.2, '#ffe14d'], [3.2, -4.6, '#ff3fa8']] as const) s.group.add(pool(col, 4, x, -0.33, z, 0.4));
    s.group.add(drift(c, s.time, { n: 60, colors: ['#ff8fd8', '#8ff4ff', '#ffe98a'], size: 0.09, speed: 0.22, add: true, high: 4, low: 0 }));
  },
  seat: () =>
    shadedModel((b) => {
      b.cyl(0.84, 0.84, 0.24, { y: -0.14, color: '#d41f4a', top: '#ff5f84', finish: 'gloss', seg: 36 });
      for (const y of [-0.05, -0.24]) b.torus(0.84, 0.045, { y, rx: PI / 2, color: '#f2f4ff', finish: 'metal', seg: 36 });
      b.cyl(0.14, 0.18, 0.34, { y: -0.4, color: '#c9cfe6', finish: 'metal', seg: 16 });
      b.sphere(0.06, { y: -0.01, sy: 0.4, color: '#a3123a', seg: 10 });
    }),
  pin: () => bowlingPin(),
};

/* ================= 12. the pirates ================= */

function pirateShip(s: number) {
  const g = new THREE.Group();
  g.add(
    shadedModel((b) => {
      b.sphere(1, { sx: 1.5, sy: 0.55, sz: 0.55, theta: [PI / 2, PI / 2], y: 0.4, color: '#5a2f1c', top: '#a8663a', finish: 'satin', seg: 24 });
      b.box(3.0, 0.1, 1.0, { y: 0.42, color: '#c98a4e', r: 0.04 });
      b.box(0.8, 0.5, 0.9, { x: -1.2, y: 0.65, color: '#8a4a28', top: '#c47c48', r: 0.05 });
      for (const [x, h] of [[-0.35, 2.4], [0.7, 1.9]]) {
        b.cyl(0.04, 0.06, h, { x, y: 0.4 + h / 2, color: '#6b3d22', seg: 10 });
        for (const k of [0.45, 0.8]) b.sphere(0.5, { x: x + 0.1, y: 0.4 + h * k, sx: 0.3, sy: k > 0.6 ? 0.6 : 0.85, sz: 1.15, color: '#e8d8c0', top: '#fffaf0', finish: 'fabric', seg: 18 });
      }
      b.box(0.04, 0.34, 0.5, { x: -0.35, y: 3.0, color: '#15101f', r: 0.01 });
    }),
  );
  g.scale.setScalar(s);
  return g;
}
const pirates: Theme = {
  music: 'dj1',
  sky: { top: '#3a2a8a', horizon: '#ffb27a', glsl: 'float cl=smoothstep(.4,.72,fbm(s*vec2(.9,3.)+t*.012)); k=mix(k,vec3(1.,.5,.42),cl*.6*(1.-h)*smoothstep(.02,.2,h));' },
  light: { key: '#ffd29a', power: 2.3, from: [-6, 8, 2.5], up: '#ffd8c8', down: '#6a4a8a', soft: 1.1, fill: '#7f9cff', rim: '#ffb060', env: 0.5 },
  ground: {
    y: -1.0,
    colors: ['#58e0cf', '#1795b0', '#123f86', '#ffd9a0'],
    from: 11,
    glsl: `float q=d-.3; float deep=smoothstep(0.,2.4,q+(noise(p*.6+t*.07)-.5)); vec3 k=mix(a,b,deep); k=mix(k,c,smoothstep(1.8,5.,q));
vec2 w=p+vec2(sin(p.y*1.1+t*.8),cos(p.x*.9+t*.7))*.18; vec2 v=cells(w*1.05,t); float net=smoothstep(.2,.0,v.y-v.x); k+=vec3(1.,.82,.6)*net*net*.34*(1.-deep*.5);
float wa=sin(p.y*3.2+sin(p.x*1.3+t)*1.1+t*1.5); k+=vec3(1.,.66,.4)*smoothstep(.86,1.,wa)*.2*deep; k*=1.-.22*smoothstep(1.2,.1,land(p-vec2(.55,.5)));
float n=noise(p*2.8+t*.4)*.3; float f1=q-.2-.2*sin(t*.9)*.5-n*.6; k=mix(k,vec3(1.),smoothstep(.1,.02,abs(f1))*.9); k=mix(k,mix(a,vec3(1.),.6),smoothstep(.02,-.3,f1)*.7); return k;`,
  },
  land: {
    edge: 0.16,
    paint(g, c) {
      const rnd = mulberry32(8);
      fillAll(g, c, '#ffdc98');
      // the island: sand, and an X that says enough
      specks(g, c, rnd, 2200, ['#f4c274', '#fff0c8', '#e2ab62'], 0.008, 0.022);
      const [hx, hz] = c.def.hole;
      g.strokeStyle = '#d8433a';
      g.lineCap = 'round';
      g.setLineDash([0.16, 0.16]);
      g.lineWidth = 0.09;
      g.beginPath();
      g.moveTo(-1.6, -2.2);
      g.bezierCurveTo(-1.2, -2.9, -0.5, -2.2, 0, -2.8);
      g.stroke();
      g.setLineDash([]);
      g.lineWidth = 0.17;
      g.strokeStyle = 'rgba(216,67,58,.9)';
      for (const k of [-1, 1]) {
        g.beginPath();
        g.moveTo(hx - 0.78, hz - 0.78 * k);
        g.lineTo(hx + 0.78, hz + 0.78 * k);
        g.stroke();
      }
      // the deck
      g.fillStyle = '#8a4f2a';
      g.fillRect(-3, 0.3, 6, 7);
      for (let i = -11; i < 12; i++)
        for (let z = 0.3 - rnd() * 1.2; z < 7; ) {
          const l = 1.1 + rnd();
          g.fillStyle = mix('#b8733f', '#dd9d5c', rnd());
          g.fillRect(i * 0.235 + 0.01, z + 0.01, 0.215, l - 0.02);
          g.fillStyle = 'rgba(70,32,20,.7)';
          for (const q of [0.07, l - 0.09]) for (const e of [0.05, 0.17]) g.fillRect(i * 0.235 + e, z + q, 0.022, 0.022);
          z += l;
        }
      // a compass rose
      g.save();
      g.translate(0, 3.75);
      for (let i = 0; i < 8; i++) {
        g.rotate(PI / 4);
        const r = i % 2 ? 0.86 : 0.55;
        g.fillStyle = i % 2 ? '#fff0cf' : '#f5c048';
        g.beginPath();
        g.moveTo(0, -r);
        g.lineTo(0.12, 0);
        g.lineTo(-0.12, 0);
        g.fill();
      }
      g.strokeStyle = '#fff0cf';
      g.lineWidth = 0.05;
      g.beginPath();
      g.arc(0, 0, 0.66, 0, TAU);
      g.stroke();
      g.restore();
    },
    side: { out: (t, p) => (p.z > 0.3 ? 0.2 + Math.sin(t * PI * 0.9) * 0.14 - t * 0.2 : 0.14 + t * 0.55), colors: ['#a8622f', '#d9a058', '#b87a42', '#8a5230'], rows: 8 },
  },
  rim: {
    r: 0.145,
    lift: 0.16,
    long: 0.42,
    paint(g) {
      g.fillStyle = '#d9a566';
      g.fillRect(0, 0, 128, 128);
      for (const o of [-128, 0, 128]) {
        g.strokeStyle = '#7d4a28';
        g.lineWidth = 11;
        g.beginPath();
        g.moveTo(o - 20, 148);
        g.lineTo(o + 148, -20);
        g.stroke();
        g.strokeStyle = '#ffe0a8';
        g.lineWidth = 30;
        g.beginPath();
        g.moveTo(o + 44, 148);
        g.lineTo(o + 212, -20);
        g.stroke();
      }
    },
  },
  ball: '#ff3b4e',
  flag: '#1d1530',
  basket: ['#a8661f', '#ffe07a', '#d8433a'],
  tee: ['#1d1530', '#ffd34d'],
  wall: 0.45,
  dust: '#ffe7b4',
  hero: [0.3, 1.9, -6.8],
  build(s) {
    const { c } = s;
    // gold knobs on the rail
    s.group.add(shadedModel((b) => along(c, 0.95, (x, y, z) => { b.cyl(0.085, 0.1, 0.36, { x, y: y + 0.12, z, color: '#8a4f2a', top: '#c98a4e', seg: 12 }); b.sphere(0.105, { x, y: y + 0.34, z, color: '#e09a1e', top: '#ffe07a', finish: 'metal', seg: 12 }); })));
    // cannons that look over the side
    s.group.add(
      shadedModel((b) => {
        for (const [x, z, a] of [[-2.1, 3.1, PI], [2.1, 3.1, 0], [-1.95, 4.6, PI], [1.98, 4.6, 0]])
          b.within(1, [x, 0.02, z], (m) => {
            m.cyl(0.13, 0.18, 0.72, { x: 0.18, y: 0.12, rz: -PI / 2, color: '#1c1a2c', top: '#5a5878', finish: 'metal', seg: 18 });
            m.torus(0.14, 0.035, { x: 0.53, y: 0.12, ry: PI / 2, color: '#e0a02a', finish: 'metal', seg: 18 });
            m.cyl(0.1, 0.1, 0.02, { x: 0.546, y: 0.12, rz: PI / 2, color: '#06040c', seg: 16 });
          }, -a);
      }),
    );
    // the wheel at the back of the ship
    const wheel = shadedModel((b) => {
      b.torus(0.42, 0.05, { color: '#8a4a22', top: '#d08a4a', finish: 'gloss', seg: 30 });
      b.sphere(0.1, { color: '#e0a02a', top: '#fff0a0', finish: 'metal', seg: 14 });
      for (let i = 0; i < 8; i++) b.cyl(0.028, 0.034, 0.62, { x: Math.cos(i * PI * 0.25) * 0.31, y: Math.sin(i * PI * 0.25) * 0.31, rz: i * PI * 0.25 - PI / 2, color: '#a8622f', finish: 'gloss', seg: 8 });
    });
    s.add(wheel, 0, 0.42, 6.28).rotation.x = -0.5;
    s.tick((t) => (wheel.rotation.z = Math.sin(t * 0.6) * 0.7));
    // the mast stands outside, with the flag of the cats
    const mast = new THREE.Group();
    mast.add(
      shadedModel((b) => {
        b.cyl(0.08, 0.12, 3.9, { y: 1.9, color: '#6b3d22', top: '#b87a48', seg: 14 });
        b.cyl(0.34, 0.26, 0.34, { y: 3.0, color: '#8a4f2a', top: '#d09a5c', seg: 20 });
        b.torus(0.34, 0.035, { y: 3.16, rx: PI / 2, color: '#e0a02a', finish: 'metal', seg: 22 });
      }),
    );
    const jolly = sign(1.35, 0.9, (g, W, H) => {
      g.fillStyle = '#17101f';
      g.fillRect(0, 0, W, H);
      catFace(g, W / 2, H * 0.5, H * 0.25, '#ffffff', '#17101f', '#17101f');
      g.strokeStyle = '#ffffff';
      g.lineWidth = H * 0.06;
      g.lineCap = 'round';
      for (const k of [-1, 1]) {
        g.beginPath();
        g.moveTo(W / 2 - k * W * 0.27, H * 0.93);
        g.lineTo(W / 2 + k * W * 0.27, H * 0.72);
        g.stroke();
      }
    }, false);
    (jolly.material as THREE.Material).side = THREE.DoubleSide;
    jolly.position.set(0.72, 3.52, 0);
    mast.add(jolly);
    s.add(mast, -2.95, -1, 1.55, -0.1);
    s.take(-2.95, 1.55, 0.6);
    s.tick((t) => (jolly.rotation.y = Math.sin(t * 2.1) * 0.24));
    // the rock with the face of a cat, and what is hidden in its mouth
    const rock = new THREE.Group();
    rock.add(
      shadedModel((b) => {
        const q = { color: '#6a5a78', top: '#c9b4c0', finish: 'matte' } as const;
        b.sphere(1.9, { y: 0.7, sy: 0.92, sz: 0.7, ...q, seg: 34 });
        for (const k of [-1, 1]) {
          b.cone(0.62, 1.2, { x: k * 1.15, y: 2.35, rz: -k * 0.28, sz: 0.7, ...q, seg: 20 });
          b.sphere(0.45, { x: k * 0.72, y: 1.25, z: 1.12, sz: 0.4, color: '#1d1430', seg: 20 });
          b.sphere(0.5, { x: k * 2.2, y: -0.1, z: 0.3, ...q, seg: 16 });
        }
        b.sphere(0.72, { y: 0.15, z: 1.02, sz: 0.5, sy: 0.85, color: '#170f26', seg: 24 });
        b.sphere(0.16, { y: 0.9, z: 1.36, sz: 0.6, sy: 0.7, color: '#ff9fb5', seg: 12 });
      }),
      unlit(model((b) => { for (const k of [-1, 1]) b.sphere(0.2, { x: k * 0.72, y: 1.25, z: 1.27, sz: 0.3, color: '#ffd35e', top: '#fff6c0', seg: 14 }); })),
      glow('#ffb52e', 2.4, V(0, 0.2, 1.5), 0.7),
      shadedModel((b) => { const r = mulberry32(5); for (let i = 0; i < 46; i++) { const a = r() * PI; const d = r() * 0.85; b.cyl(0.11, 0.11, 0.04, { x: Math.cos(a) * d, y: -0.28 + (1 - d) * 0.42 * r(), z: 1.3 + Math.sin(a) * d * 0.6, rx: r() * 0.9, rz: r() * 0.9, color: '#f0a81e', top: '#ffe88a', finish: 'metal', seg: 14 }); } }),
    );
    s.add(rock, 0.45, -0.95, -7.3, 0, 0.98);
    s.take(0.45, -7.3, 2.2);
    for (const [x, z, h, a] of [[2.75, -4.9, 2.3, 0.3], [-2.75, -5.4, 2.1, 2.8], [2.9, -1.2, 1.7, -0.4]]) {
      s.take(x, z, 0.5);
      s.add(shadedModel((b) => b.sphere(0.72, { sy: 0.4, color: '#e0b070', top: '#ffe3a8', finish: 'fabric', seg: 24 })), x, -1.0, z);
      const p = palm(mulberry32(Math.round(h * 50)), h);
      s.add(p.g, x, -0.82, z, a, 0.9);
      s.tick((t) => p.crown.rotation.set(Math.sin(t * 1.1 + x) * 0.06, 0, Math.cos(t * 0.9 + z) * 0.06));
    }
    // somebody lives under here
    for (const [i, [x, z]] of [[2.55, 1.0], [-1.85, -0.35], [1.75, -0.2]].entries()) {
      s.take(x, z, 0.5);
      const arm = shadedModel((b) => {
        for (let k = 0; k < 15; k++) {
          const u = k / 14;
          const a = u * u * 4.4;
          const [px, py] = [Math.sin(a) * 0.42 * u, u * 1.5 - Math.max(0, u - 0.6) * 0.85];
          b.sphere(lerp(0.24, 0.07, u), { x: px, y: py, color: '#c93f86', top: '#ff8fbe', finish: 'gloss', seg: 14 });
          if (k % 2 && k < 13) b.sphere(lerp(0.08, 0.03, u), { x: px - 0.06, y: py, z: lerp(0.2, 0.06, u), sz: 0.5, color: '#ffd6e6', finish: 'satin', seg: 8 });
        }
      });
      s.add(arm, x, -1.15, z, i * 2.1 - 0.6, 0.95);
      s.tick((t) => {
        arm.rotation.z = Math.sin(t * 1.2 + i * 2) * 0.16;
        arm.position.y = -1.15 + Math.sin(t * 0.8 + i * 2) * 0.12;
      });
    }
    const far = s.add(pirateShip(0.85), -3.9, -1.1, -3.1, 0.5);
    s.take(-3.9, -3.1, 1.1);
    s.tick((t) => {
      far.rotation.z = Math.sin(t * 0.9) * 0.05;
      far.position.y = -1.1 + Math.sin(t * 1.1) * 0.05;
    });
    const barrels = s.scatter(8, 0.34, (i) => shadedModel((b) => {
      if (i % 2) {
        b.cyl(0.24, 0.24, 0.6, { y: 0.1, rz: 1.25, color: '#8a4f2a', top: '#d09a5c', seg: 18 });
        for (const k of [-0.17, 0.17]) b.torus(0.245, 0.03, { x: k * 0.95, y: 0.1 - k * 0.32, rz: 1.25, ry: 0, rx: PI / 2, color: '#4a4a62', finish: 'metal', seg: 18 });
      } else { b.sphere(0.2, { y: 0.12, sy: 1.25, color: '#2f9a72', top: '#a8f0c8', finish: 'gloss', seg: 16 }); b.cyl(0.07, 0.09, 0.2, { y: 0.42, color: '#2f9a72', top: '#a8f0c8', finish: 'gloss', seg: 12 }); b.cyl(0.075, 0.075, 0.09, { y: 0.55, color: '#c98a4e', seg: 10 }); }
    }), { gap: 0.8, y: -1.0 });
    s.tick((t) => barrels.forEach((f, i) => { f.position.y = -1.02 + Math.sin(t * 1.3 + i * 2) * 0.05; f.rotation.z = Math.sin(t * 1.1 + i) * 0.1; }));
    s.group.add(drift(c, s.time, { n: 50, colors: ['#ffe2a8', '#ffffff'], size: 0.08, speed: 0.25, add: true, high: 3, low: -0.8 }));
  },
  // a chest full of gold
  seat: () =>
    shadedModel((b) => {
      b.box(1.5, 0.62, 1.0, { y: -0.42, color: '#7a3f20', top: '#b06a38', r: 0.06, finish: 'satin' });
      for (const x of [-0.5, 0, 0.5]) b.box(0.13, 0.66, 1.06, { x, y: -0.42, color: '#d8951e', top: '#ffdf70', r: 0.02, finish: 'metal' });
      b.box(1.56, 0.12, 1.06, { y: -0.13, color: '#d8951e', top: '#ffdf70', r: 0.03, finish: 'metal' });
      const r = mulberry32(4);
      for (let i = 0; i < 60; i++) b.cyl(0.11, 0.11, 0.035, { x: (r() - 0.5) * 1.35, y: -0.05 + r() * 0.07, z: (r() - 0.5) * 0.9, rx: (r() - 0.5) * 0.8, rz: (r() - 0.5) * 0.8, color: '#f0a81e', top: '#ffec94', finish: 'metal', seg: 14 });
      for (const [x, z, col] of [[-0.6, 0.42, '#ff3f6d'], [0.62, 0.4, '#35c8f0'], [0.35, 0.5, '#58d88a']] as const) b.sphere(0.1, { x, y: 0.04, z, color: col, top: pale(col, 0.5), finish: 'gloss', seg: 8 });
      b.cyl(0.13, 0.13, 0.05, { y: -0.34, z: 0.53, rx: PI / 2, color: '#ffdf70', finish: 'metal', seg: 18 });
    }),
  spool: (r) =>
    shadedModel((b) => {
      b.lathe([[0.001, 0], [r * 0.8, 0], [r * 1.02, 0.3], [r * 0.8, 0.6], [0.001, 0.6]], { color: '#8a4f2a', top: '#d09a5c', finish: 'satin', seg: 24 });
      for (const y of [0.12, 0.48]) b.torus(r * 0.94, 0.03, { y, rx: PI / 2, color: '#4a4a62', finish: 'metal', seg: 24 });
      for (const [x, z] of [[0, 0], [0.13, 0.06], [-0.1, 0.1], [0.02, -0.14]]) b.sphere(0.085, { x, y: 0.63, z, color: '#e0352f', top: '#ffb24a', finish: 'gloss', seg: 10 });
    }),
  // in the barrel of powder, out of the big cannon
  portal: () => ({
    in: shaded(model((b) => {
      b.cyl(0.35, 0.3, 0.5, { y: -0.26, open: true, color: '#2a1620', top: '#8a4f2a', seg: 26 });
      b.cyl(0.3, 0.3, 0.02, { y: -0.48, color: '#120a14', seg: 24 });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; b.box(0.12, 0.1, 0.07, { x: Math.cos(a) * 0.4, y: 0.03, z: Math.sin(a) * 0.4, ry: -a + PI / 2, color: i % 2 ? '#a8622f' : '#c98a4e', r: 0.015 }); }
      b.torus(0.45, 0.032, { y: 0.03, rx: PI / 2, color: '#e0a02a', finish: 'metal', seg: 30 });
    })),
    out: (() => {
      const g = new THREE.Group();
      const gun = shadedModel((b) => {
        b.cyl(0.27, 0.36, 1.05, { x: 0.06, rz: -PI / 2, color: '#1c1a2c', top: '#6a688c', finish: 'metal', seg: 26 });
        b.sphere(0.36, { x: -0.46, color: '#1c1a2c', top: '#6a688c', finish: 'metal', seg: 22 });
        b.sphere(0.11, { x: -0.84, color: '#e0a02a', finish: 'metal', seg: 12 });
        for (const [x, r] of [[0.56, 0.31], [0.1, 0.335], [-0.3, 0.365]]) b.torus(r, 0.05, { x, ry: PI / 2, color: '#e0a02a', top: '#ffe48a', finish: 'metal', seg: 26 });
        b.cyl(0.21, 0.21, 0.02, { x: 0.592, rz: PI / 2, color: '#05030a', seg: 22 });
      });
      gun.position.y = 0.44;
      gun.rotation.z = 0.62;
      g.add(gun, shadedModel((b) => { for (const z of [-0.36, 0.36]) { b.cyl(0.27, 0.27, 0.11, { x: -0.1, y: 0.26, z, rx: PI / 2, color: '#8a4a22', top: '#d08a4a', seg: 22 }); b.cyl(0.09, 0.09, 0.14, { x: -0.1, y: 0.26, z, rx: PI / 2, color: '#e0a02a', finish: 'metal', seg: 14 }); } }));
      return g;
    })(),
  }),
};

/* ================= 13. the mushroom wood ================= */

function toadstool(b: B, x: number, y: number, z: number, r: number, h: number, cap: string, o: { spots?: string; lean?: number; flat?: number; lite?: boolean } = {}) {
  const top = y + h;
  const dx = (o.lean ?? 0) * h;
  // (the little ones in the hedge and on the ground are made of less)
  const few = !!o.lite;
  if (few) b.cyl(r * 0.26, r * 0.38, h, { x: x + dx * 0.5, y: y + h / 2, z, color: '#e0cdb4', top: '#fff8ea', finish: 'satin', seg: 8 });
  else for (let i = 0; i < 6; i++) { const u = i / 5; b.cyl(r * lerp(0.34, 0.24, u), r * lerp(0.4, 0.3, u), h / 4.6, { x: x + dx * u * u, y: y + u * h * 0.9, z, color: '#e0cdb4', top: '#fff8ea', finish: 'satin', seg: 16 }); }
  b.cyl(r * 0.86, r * 0.4, r * 0.12, { x: x + dx, y: top - r * 0.03, z, color: '#f0d9c0', top: '#fff0dc', finish: 'satin', seg: few ? 12 : 26 });
  b.sphere(r, { x: x + dx, y: top, z, sy: o.flat ?? 0.72, theta: [0, PI / 2], color: dark(cap, 0.18), top: pale(cap, 0.22), finish: 'gloss', seg: few ? 14 : 30 });
  for (let i = 0; i < (few ? 5 : 9); i++) {
    const [a, u] = [i * 2.4, 0.3 + ((i * 0.37) % 0.55)];
    b.sphere(r * (0.1 + (i % 3) * 0.035), { x: x + dx + Math.cos(a) * r * u * 0.98, y: top + Math.sqrt(1 - u * u) * r * (o.flat ?? 0.72), z: z + Math.sin(a) * r * u * 0.98, sy: 0.5, color: o.spots ?? '#fff6ea', top: '#ffffff', finish: 'satin', seg: few ? 5 : 10 });
  }
}
const mushrooms: Theme = {
  music: 'dr1',
  sky: { top: '#0c2a4a', horizon: '#3f9a8c', glsl: 'float cl=fbm(s*vec2(2.,.7)); k=mix(k,vec3(.05,.2,.25),smoothstep(.45,.62,cl)*smoothstep(.5,.0,h)*.8); k+=step(.998,hash(floor(s*36.)))*smoothstep(.25,.6,h);' },
  light: { key: '#fff0c4', power: 1.9, from: [-4.5, 10, 4], up: '#b4f0e0', down: '#2f6a6a', soft: 1.2, fill: '#8fd0ff', rim: '#c9ffb0', env: 0.42 },
  ground: {
    y: -1.15,
    colors: ['#1f6a58', '#123f4a', '#7affc8', '#c9ff8a'],
    from: 9,
    glsl: `float n=fbm(p*.9); vec3 k=mix(b,a,smoothstep(.3,.7,n)); k*=.72+.5*noise(p*7.); float fern=smoothstep(.72,.9,noise(p*vec2(9.,3.5)+n*4.)); k+=vec3(.1,.3,.16)*fern;
vec2 q=p*1.9; vec2 id=floor(q); vec2 o=hash2(id)*.7+.15; float h=hash(id+4.); float r=length(fract(q)-o); float pu=.6+.4*sin(t*1.6+h*20.); k+=mix(c,e,h)*(smoothstep(.09,.03,r)+exp(-r*7.)*.35)*step(.52,h)*pu;
float mist=smoothstep(.35,.75,fbm(p*.42+vec2(t*.05,-t*.03))); k=mix(k,vec3(.42,.82,.76),mist*.3); k*=1.-.4*smoothstep(1.2,.1,land(p-vec2(.45,.45))); k+=c*exp(-max(d,0.)*1.6)*.12; return k;`,
  },
  land: {
    edge: 0.24,
    paint(g, c) {
      const rnd = mulberry32(13);
      fillAll(g, c, '#7fd069');
      specks(g, c, rnd, 1500, ['#92de76', '#6cc15c', '#a6ea86', '#5fb455'], 0.03, 0.1);
      // soft rings in the moss
      for (const [x, z] of [c.def.tee, [0.95, 0.05], c.def.hole] as const)
        for (let r = 0.5; r < 1.5; r += 0.32) {
          g.strokeStyle = 'rgba(210,255,170,.32)';
          g.lineWidth = 0.09;
          g.beginPath();
          g.arc(x, z, r, 0, TAU);
          g.stroke();
        }
      // clover, daisies and little mushrooms
      for (let i = 0; i < 90; i++) {
        const [x, z] = [lerp(c.box.x0, c.box.x1, rnd()), lerp(c.box.z0, c.box.z1, rnd())];
        if (c.field(x, z) > -0.3) continue;
        if (i % 3) {
          g.fillStyle = '#4ba552';
          for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 2.1) * 0.05, z + Math.sin(k * 2.1) * 0.05, 0.048, 0.04, 0, 0, TAU); g.fill(); }
        } else {
          g.fillStyle = '#ffffff';
          for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.05) * 0.06, z + Math.sin(k * 1.05) * 0.06, 0.042, 0.03, k * 1.05, 0, TAU); g.fill(); }
          g.fillStyle = '#ffc62e';
          g.beginPath();
          g.arc(x, z, 0.033, 0, TAU);
          g.fill();
        }
      }
    },
    // the trunks of very old trees
    side: { out: (t, p) => 0.12 + Math.sin(p.x * 7 + p.z * 6) * 0.045 + t * t * 0.3 * (1 + Math.sin(p.x * 4 - p.z * 3) * 0.6), colors: ['#6cc15c', '#8a5a36', '#7a4a30', '#54304a'], rows: 9 },
  },
  rim: {
    r: 0.17,
    lift: 0.08,
    long: 0.5,
    wob: (i) => 0.86 + Math.sin(i * 1.15) * 0.24,
    paint(g) {
      const rnd = mulberry32(2);
      g.fillStyle = '#4aa84e';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 130; i++) { g.fillStyle = ['#62c45a', '#7ddb68', '#3a944a'][i % 3]; g.beginPath(); g.ellipse(rnd() * 128, rnd() * 128, 9, 5, rnd() * 3, 0, TAU); g.fill(); }
    },
  },
  ball: '#ff5fb0',
  flag: '#ff4a4a',
  tee: ['#ff5a4f', '#ffffff'],
  wall: 0.25,
  dust: '#d6ffb4',
  hero: [0.1, 2.4, -7.4],
  build(s) {
    const { c, rnd } = s;
    // little mushrooms in the hedge
    s.group.add(shadedModel((b) => along(c, 0.62, (x, y, z, _a, i) => toadstool(b, x + Math.sin(i * 5) * 0.06, y + 0.1, z, 0.1 + (i % 3) * 0.025, 0.14 + (i % 4) * 0.03, ['#ff5a4f', '#ffb52e', '#b06bff', '#4fc8f0'][i % 4], { lite: true }), 0.17)));
    // where the mushrooms live
    const house = (x: number, z: number, k: number, cap: string, turn: number) => {
      const g = new THREE.Group();
      g.add(
        shadedModel((b) => {
          b.lathe([[0.001, 0], [0.82, 0], [0.9, 0.35], [0.74, 0.95], [0.6, 1.45], [0.001, 1.5]], { color: '#dcc4a4', top: '#fff6e4', finish: 'satin', seg: 32 });
          toadstool(b, 0, 0.35, 0, 1.38, 1.1, cap, { flat: 0.78 });
          b.cyl(0.25, 0.25, 0.1, { y: 0.52, z: 0.82, rx: PI / 2, color: '#6a3f24', seg: 24 });
          b.box(0.5, 0.52, 0.1, { y: 0.26, z: 0.82, color: '#6a3f24', r: 0.01 });
          b.box(0.38, 0.5, 0.13, { y: 0.28, z: 0.83, color: '#a8502e', top: '#e0824a', r: 0.05 });
          b.sphere(0.04, { x: 0.11, y: 0.3, z: 0.92, color: '#ffd34d', finish: 'metal', seg: 8 });
          b.cyl(0.13, 0.15, 0.6, { x: 0.65, y: 2.3, color: '#b08a78', top: '#e0c0a8', seg: 14 });
          for (let i = 0; i < 4; i++) b.cyl(0.26 - i * 0.02, 0.28, 0.07, { x: Math.sin(i) * 0.06, y: 0.02, z: 1.15 + i * 0.36, color: '#a89aa8', top: '#ded2da', seg: 14 });
        }),
        unlit(model((b) => { for (const [px, py] of [[-0.48, 0.92], [0.48, 0.92]]) { b.cyl(0.15, 0.15, 0.06, { x: px, y: py, z: 0.62, rx: PI / 2, ry: 0, color: '#ffcb62', top: '#fff2b8', seg: 20 }); } })),
        glow('#ffc24a', 1.9, V(0, 0.9, 1.0), 0.5),
      );
      s.add(g, x, -1.15, z, turn, k);
      s.take(x, z, 1.3 * k);
      const puffs = [0, 1, 2].map(() => shaded(model((b) => b.sphere(0.16, { color: '#ffffff', finish: 'satin', seg: 12 })), false));
      g.add(...puffs);
      s.tick((t) => puffs.forEach((p, i) => { const u = (t * 0.28 + i / 3) % 1; p.position.set(0.65 + Math.sin(u * 5) * 0.14, 2.65 + u * 1.2, 0); p.scale.setScalar(Math.sin(u * PI) * (0.6 + u)); }));
    };
    house(-0.5, -7.5, 1.15, '#ff4a4a', 0.1);
    house(-2.95, 0.6, 0.72, '#ffa22e', 0.7);
    house(2.95, 4.15, 0.68, '#8a5bff', -0.55);
    // giants that give light
    for (const [x, z, h, r, col] of [[2.3, -7.0, 2.6, 0.95, '#35d8d0'], [-3.3, -3.2, 2.2, 0.75, '#5f8fff'], [3.3, -2.9, 1.9, 0.7, '#c56bff'], [-3.3, 4.6, 1.6, 0.6, '#35d8d0'], [1.9, 2.55, 1.0, 0.42, '#5f8fff']] as const) {
      s.take(x, z, r * 0.6);
      const g = new THREE.Group().add(shadedModel((b) => toadstool(b, 0, 0, 0, r, h, col, { spots: '#eaffff', lean: x > 0 ? -0.12 : 0.12 })), glow(col, r * 4.2, V(0, h, 0), 0.5), pool(col, r * 5, 0, 0.05, 0, 0.5));
      s.add(g, x, -1.15, z);
      const k = Math.sin(x * 9);
      s.tick((t) => (g.rotation.z = Math.sin(t * 0.7 + k * 5) * 0.02));
    }
    s.scatter(26, 0.24, (i) => shadedModel((b) => {
      if (i % 3 === 2) for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; for (let n = 0; n < 5; n++) b.sphere(0.1, { x: Math.cos(a) * (0.07 + n * 0.075), y: 0.1 + Math.sin(n * 0.7) * 0.28, z: Math.sin(a) * (0.07 + n * 0.075), sy: 0.35, sx: 0.8, color: '#2f8a5a', top: '#8fe08a', seg: 7 }); }
      else for (let k = 0; k < 3; k++) toadstool(b, (rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4, 0.12 + rnd() * 0.12, 0.2 + rnd() * 0.3, ['#ff5a4f', '#ffb52e', '#b06bff', '#4fc8f0', '#ff7fb0'][(i + k) % 5], { lite: true });
    }), { gap: 0.3, far: 2.2 });
    // snails are in no hurry at all
    [[2.5, 1.9, -0.6], [-2.5, -1.3, 0.6]].forEach(([x, z, a], i) => {
      s.take(x, z, 0.4);
      const o = s.add(shadedModel((b) => {
        b.capsule(0.11, 0.55, { y: 0.1, rz: PI / 2, color: '#e0b88a', top: '#ffe4c0', finish: 'gloss' });
        for (let k = 0; k < 20; k++) { const u = k / 20; b.sphere(0.15 * (1 - u * 0.55), { x: -0.08 + Math.cos(u * 11) * 0.2 * (1 - u), y: 0.36 + Math.sin(u * 11) * 0.2 * (1 - u), sz: 1.15 + u * 0.6, color: i ? '#4f8fe0' : '#e0567f', top: i ? '#a8d4ff' : '#ffb4cc', finish: 'gloss', seg: 12 }); }
        for (const q of [-0.06, 0.06]) { b.cyl(0.018, 0.022, 0.24, { x: 0.38, y: 0.26, z: q, rz: -0.3, color: '#e0b88a', seg: 6 }); b.sphere(0.04, { x: 0.42, y: 0.39, z: q, color: '#2b1838', finish: 'gloss', seg: 8 }); }
      }), x, -1.12, z, a, 1.1);
      s.tick((t) => { o.scale.x = 1.1 + Math.sin(t * 1.4 + i) * 0.05; });
    });
    s.group.add(drift(c, s.time, { n: 110, colors: ['#e6ff8a', '#8affd0', '#fff0a0'], size: 0.15, speed: 0.18, sway: 0.7, add: true, high: 3.4, low: -1 }));
  },
  seat: () => shadedModel((b) => { toadstool(b, 0, -1.1, 0, 0.92, 0.72, '#8a5bff', { flat: 0.42 }); }),
  jump: (r) =>
    shadedModel((b) => {
      // a springy cap, close to the ground
      b.cyl(r * 0.5, r * 0.6, 0.12, { y: 0.05, color: '#e0cdb4', top: '#fff8ea', seg: 24 });
      b.sphere(r * 1.02, { y: 0.05, sy: 0.34, theta: [0, PI / 2], color: '#e0283a', top: '#ff6a5a', finish: 'gloss', seg: 36 });
      b.torus(r * 1.0, 0.035, { y: 0.05, rx: PI / 2, color: '#fff0dc', finish: 'satin', seg: 36 });
      for (let i = 0; i < 9; i++) { const [a, u] = [i * 2.4, i ? 0.42 + (i % 3) * 0.18 : 0]; b.sphere(r * (0.17 - (i % 3) * 0.03), { x: Math.cos(a) * r * u, y: 0.05 + Math.sqrt(1 - u * u) * r * 0.345, z: Math.sin(a) * r * u, sy: 0.25, color: '#fff6ea', top: '#ffffff', finish: 'satin', seg: 12 }); }
    }),
};

/* ================= 14. the record ================= */

const record: Theme = {
  music: 'dj4',
  sky: { top: '#0d0630', horizon: '#5a1fa8', glsl: 'float b2=smoothstep(.9,1.,sin(s.x*2.2+t*.6)*.5+.5); k+=vec3(.9,.2,.8)*b2*.3*(1.-h); k+=vec3(.1,.6,1.)*smoothstep(.9,1.,sin(s.x*1.7-t*.8+2.)*.5+.5)*.3*(1.-h);' },
  light: { key: '#ffe8ff', power: 1.7, from: [-4, 11, 4], up: '#b89aff', down: '#3a1a7a', soft: 1.1, fill: '#4fd8ff', rim: '#ff5fd0', env: 0.65 },
  ground: {
    y: -0.45,
    colors: ['#ff3fa8', '#35c8ff', '#ffd23d', '#8a4fff'],
    from: 9,
    // a floor to dance on: every tile lights up on the beat
    glsl: `vec2 q=p*.92+vec2(.1,.3); vec2 id=floor(q); vec2 f=fract(q); float beat=floor(t*1.9); float u=fract(t*1.9); float h=hash(id+beat*.37); float h0=hash(id+(beat-1.)*.37);
vec3 c1=h<.25?a:h<.5?b:h<.75?c:e; vec3 c0=h0<.25?a:h0<.5?b:h0<.75?c:e; float on=step(.42,hash(id*1.7+beat)); float on0=step(.42,hash(id*1.7+beat-1.)); float s2=smoothstep(0.,.3,u);
vec3 k=mix(c0*on0,c1*on,s2); vec2 m=abs(f-.5); float edge=smoothstep(.49,.43,max(m.x,m.y)); float mid=exp(-dot(f-.5,f-.5)*3.); k=vec3(.07,.035,.17)+k*edge*(.2+.65*mid); k+=vec3(.18,.1,.35)*(1.-edge)*.5;
k*=mix(.4,1.,smoothstep(.1,1.,d)); k*=1.-.35*smoothstep(1.,.1,land(p-vec2(.4,.4))); return k;`,
  },
  land: {
    edge: 0.1,
    mat: { rough: 0.28, rim: 0.08 },
    paint(g, c) {
      fillAll(g, c, '#2b1a5c');
      const k = g.createLinearGradient(0, c.box.z0, 0, c.box.z1);
      k.addColorStop(0, '#4a2aa0');
      k.addColorStop(1, '#2a1a66');
      g.fillStyle = k;
      g.fillRect(-4, c.box.z0 - 1, 8, 14);
      // buttons and sliders all along
      outline(g, c, -0.3);
      g.strokeStyle = '#7a52e8';
      g.lineWidth = 0.04;
      g.stroke();
      for (let i = 0; i < 7; i++) {
        const h = 0.16 + Math.abs(Math.sin(i * 2.3)) * 0.5;
        for (let y = 0; y < h; y += 0.09) { g.fillStyle = y > 0.45 ? '#ff3f7f' : y > 0.28 ? '#ffd23d' : '#3fe0a8'; g.fillRect(-0.76 + i * 0.22, -2.85 - y, 0.17, 0.065); }
      }
      g.strokeStyle = '#4fe0ff';
      g.lineWidth = 0.05;
      g.beginPath();
      for (let z = 4.3; z > 2.9; z -= 0.02) g.lineTo(Math.sin(z * 21) * 0.34 * Math.sin((z - 2.9) * 2.24), z);
      g.stroke();
      for (const [x, z, col] of [[-1.95, -3.0, '#ff3fa8'], [-1.95, -3.6, '#35c8ff'], [-1.45, -3.0, '#ffd23d'], [-1.45, -3.6, '#3fe0a8']] as const) {
        g.fillStyle = dark(col, 0.45);
        g.beginPath();
        g.roundRect(x - 0.2, z - 0.2, 0.4, 0.4, 0.08);
        g.fill();
        g.fillStyle = col;
        g.beginPath();
        g.roundRect(x - 0.165, z - 0.185, 0.33, 0.33, 0.07);
        g.fill();
      }
      g.fillStyle = '#120a2c';
      g.beginPath();
      g.arc(0, 0.2, 2.18, 0, TAU);
      g.fill();
    },
    lit(g, c) {
      outline(g, c, -0.3);
      g.strokeStyle = '#6a3fe0';
      g.lineWidth = 0.05;
      g.stroke();
      for (let i = 0; i < 7; i++) { const h = 0.16 + Math.abs(Math.sin(i * 2.3)) * 0.5; for (let y = 0; y < h; y += 0.09) { g.fillStyle = y > 0.45 ? '#a82050' : y > 0.28 ? '#a88a20' : '#208a60'; g.fillRect(-0.76 + i * 0.22, -2.85 - y, 0.17, 0.065); } }
      g.strokeStyle = '#2a90b0';
      g.lineWidth = 0.05;
      g.beginPath();
      for (let z = 4.3; z > 2.9; z -= 0.02) g.lineTo(Math.sin(z * 21) * 0.34 * Math.sin((z - 2.9) * 2.24), z);
      g.stroke();
    },
    side: { out: (t) => 0.2 + t * 0.1, colors: ['#6a3fe0', '#2a1560', '#160a38'], rows: 3, mat: { rough: 0.3 } },
  },
  rim: {
    r: 0.14,
    lift: 0.12,
    long: 0.9,
    mat: { rough: 0.16, rim: 0.4 },
    paint(g) {
      const k = g.createLinearGradient(0, 0, 128, 0);
      for (const [a, col] of [[0, '#ff3fa8'], [0.33, '#8a4fff'], [0.66, '#35c8ff'], [1, '#ff3fa8']] as const) k.addColorStop(a, col);
      g.fillStyle = k;
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = 'rgba(255,255,255,.4)';
      g.fillRect(0, 26, 128, 7);
    },
  },
  ball: '#ffe03d',
  flag: '#ff3fa8',
  basket: ['#5a2fd0', '#b8a0ff', '#35c8ff'],
  tee: ['#35c8ff', '#ffffff'],
  wall: 0.7,
  dust: '#e0c8ff',
  hero: [0, 2.9, -7.0],
  build(s) {
    const { c } = s;
    s.group.add(halo(c, '#d04fff', 0.5, 1.2, 0.55));
    // speakers as high as a house, and they really beat
    const cones: THREE.Object3D[] = [];
    const speaker = (x: number, z: number, k: number, turn: number, col: string) => {
      const g = new THREE.Group();
      g.add(
        shadedModel((b) => {
          b.box(1.7, 2.9, 1.0, { y: 1.45, color: '#1a1036', top: '#4a2f8a', r: 0.12, finish: 'satin' });
          b.box(1.52, 2.72, 0.06, { y: 1.45, z: 0.49, color: '#0f0824', top: '#2a1a58', r: 0.08, finish: 'satin' });
          for (const [y, r] of [[0.85, 0.62], [2.15, 0.4]]) b.torus(r, 0.06, { y, z: 0.53, color: col, top: pale(col, 0.5), finish: 'gloss', seg: 36 });
        }),
      );
      for (const [y, r] of [[0.85, 0.58], [2.15, 0.37]]) {
        const o = shadedModel((b) => { b.sphere(r, { sz: 0.28, color: '#2b2048', top: '#6a5a98', finish: 'satin', seg: 30 }); b.sphere(r * 0.36, { z: r * 0.24, sz: 0.5, color: dark(col, 0.1), top: pale(col, 0.4), finish: 'gloss', seg: 20 }); });
        o.position.set(0, y, 0.5);
        g.add(o);
        cones.push(o);
      }
      s.add(g, x, -0.45, z, turn, k);
      s.take(x, z, 0.95 * k);
    };
    speaker(-2.35, -7.0, 1.0, 0.22, '#35c8ff');
    speaker(2.35, -7.0, 1.0, -0.22, '#ff3fa8');
    speaker(-3.35, 3.4, 0.62, 0.55, '#ffd23d');
    speaker(3.35, 3.1, 0.62, -0.55, '#3fe0a8');
    s.tick((t) => cones.forEach((o, i) => { const u = (t * 1.9 + (i % 2) * 0.5) % 1; o.scale.setScalar(1 + Math.exp(-u * 6) * 0.13); }));
    // the ball of mirrors
    const ball = new THREE.Group();
    ball.add(
      shadedModel((b) => {
        b.sphere(0.8, { color: '#8a8fc0', finish: 'metal', seg: 24 });
        for (let j = 1; j < 11; j++) { const a = (j / 11) * PI; const n = Math.max(4, Math.round(Math.sin(a) * 22)); for (let i = 0; i < n; i++) { const p = (i / n) * TAU; b.box(0.185, 0.185, 0.03, { x: Math.sin(a) * Math.cos(p) * 0.82, y: Math.cos(a) * 0.82, z: Math.sin(a) * Math.sin(p) * 0.82, ry: -p + PI / 2, rx: 0, color: ['#ffffff', '#ffc4ea', '#bff0ff', '#e0d0ff', '#fff2b0'][(i * 3 + j) % 5], finish: 'gloss', r: 0.01 }); } }
      }),
    );
    const hang = new THREE.Group().add(ball, shadedModel((b) => { b.cyl(0.02, 0.02, 2, { y: 1.8, color: '#c9cfe6', seg: 6 }); b.cyl(0.14, 0.2, 0.14, { y: 0.86, color: '#c9cfe6', finish: 'metal', seg: 16 }); }), glow('#ffd0ff', 3.6, V(0, 0, 0.2), 0.45));
    s.add(hang, 0, 2.3, -7.6);
    s.tick((t) => (ball.rotation.y = t * 0.7));
    // beams from above, and spots of light that wander over everything
    const spots = ['#ff3fa8', '#35c8ff', '#ffd23d', '#3fe0a8', '#b06bff', '#ffffff'].map((col, i) => { const m = pool(col, 1.5, 0, 0.08, 0, 0.34); s.group.add(m); return { m, i }; });
    s.tick((t) => { for (const { m, i } of spots) m.position.set(Math.sin(t * 0.5 + i * 1.9) * 2.6, 0.09, Math.cos(t * 0.37 + i * 2.7) * 4.6); });
    // the arm of the record player, next to the record
    const arm = s.add(
      shadedModel((b) => {
        b.cyl(0.34, 0.38, 0.3, { y: 0.15, color: '#c9cfe6', top: '#ffffff', finish: 'metal', seg: 28 });
        b.cyl(0.16, 0.16, 0.44, { y: 0.4, color: '#ff3fa8', top: '#ff9ad8', finish: 'gloss', seg: 20 });
        b.tube([V(0, 0.55, 0), V(0, 0.55, -1.2), V(-0.16, 0.5, -1.75), V(-0.52, 0.42, -2.15)], 0.05, { color: '#dfe3f4', top: '#ffffff', finish: 'metal', seg: 30 });
        b.box(0.2, 0.14, 0.36, { x: -0.62, y: 0.38, z: -2.28, ry: 0.72, color: '#ffd23d', top: '#fff2a0', r: 0.03, finish: 'gloss' });
        b.sphere(0.17, { y: 0.55, z: 0.34, color: '#8a8fc0', finish: 'metal', seg: 16 });
      }),
      3.0, -0.2, 1.65, 0.05,
    );
    s.take(3.0, 1.2, 0.7);
    s.tick((t) => (arm.rotation.y = 0.05 + Math.sin(t * 0.8) * 0.02));
    // notes, sleeves and headphones
    const notes = s.scatter(9, 0.32, (i) => { const col = NEON[i % 4]; return shaded(model((b) => { b.sphere(0.17, { x: -0.1, y: 0.1, sx: 1.25, rz: 0.35, sz: 0.5, color: dark(col, 0.1), top: pale(col, 0.3), finish: 'gloss', seg: 16 }); b.box(0.055, 0.72, 0.055, { x: 0.085, y: 0.45, color: col, top: pale(col, 0.4), r: 0.02, finish: 'gloss' }); b.sphere(0.15, { x: 0.2, y: 0.72, rz: -0.8, sx: 1.2, sy: 0.4, sz: 0.3, color: col, top: pale(col, 0.4), finish: 'gloss', seg: 12 }); })); }, { gap: 0.5, far: 1.9, y: 0.1 });
    s.tick((t) => notes.forEach((n, i) => { n.position.y = 0.25 + Math.abs(Math.sin(t * 2.985 + i)) * 0.35; n.rotation.z = Math.sin(t * 2.985 + i * 2) * 0.2; }));
    s.group.add(drift(c, s.time, { n: 90, colors: ['#ff8fe0', '#8ff0ff', '#ffe98a', '#ffffff'], size: 0.1, speed: 0.3, add: true, high: 5, low: 0 }));
  },
  seat: () => {
    const g = new THREE.Group();
    g.add(shadedModel((b) => { b.box(1.55, 0.6, 1.15, { y: -0.34, color: '#1a1036', top: '#5a3fb0', r: 0.1, finish: 'satin' }); for (const x of [-0.38, 0.38]) { b.torus(0.24, 0.035, { x, y: -0.34, z: 0.58, color: x < 0 ? '#ff3fa8' : '#35c8ff', finish: 'gloss', seg: 26 }); b.sphere(0.2, { x, y: -0.34, z: 0.56, sz: 0.3, color: '#6a5a98', finish: 'satin', seg: 18 }); } b.box(1.58, 0.05, 1.18, { y: -0.03, color: '#ffd23d', r: 0.02, finish: 'gloss' }); }));
    return g;
  },
  disc: (r) => {
    const g = new THREE.Group();
    const m = plateau(r, (q, R) => {
      q.fillStyle = '#17112a';
      q.fillRect(-R, -R, R * 2, R * 2);
      for (let k = R * 0.36; k < R * 0.97; k += 3.1) { q.strokeStyle = (Math.round(k / 3.1) % 9) === 0 ? 'rgba(160,140,230,.55)' : 'rgba(110,95,170,.32)'; q.lineWidth = 1.1; q.beginPath(); q.arc(0, 0, k, 0, TAU); q.stroke(); }
      // the light in the grooves
      for (let i = 0; i < 4; i++) { const a = i * (PI / 2) + 0.5; const k = q.createConicGradient(a - 0.3, 0, 0); k.addColorStop(0, 'rgba(255,255,255,0)'); k.addColorStop(0.05, i % 2 ? 'rgba(255,120,220,.34)' : 'rgba(120,220,255,.34)'); k.addColorStop(0.1, 'rgba(255,255,255,0)'); q.fillStyle = k; q.beginPath(); q.arc(0, 0, R * 0.97, 0, TAU); q.fill(); }
      q.fillStyle = '#ff3fa8';
      q.beginPath();
      q.arc(0, 0, R * 0.35, 0, TAU);
      q.fill();
      q.fillStyle = '#ffd23d';
      q.beginPath();
      q.arc(0, 0, R * 0.29, 0, TAU);
      q.fill();
      catFace(q, 0, R * 0.03, R * 0.155, '#2a1650', '#ffe98a', '#2a1650');
      q.fillStyle = '#ffffff';
      q.font = `900 ${R * 0.062}px "Baloo 2", system-ui`;
      q.textAlign = 'center';
      for (let i = 0; i < 26; i++) { q.save(); q.rotate((i / 26) * TAU); q.fillText('DUDLEY HITS •'[i % 13], 0, -R * 0.3); q.restore(); }
    }, { rough: 0.22, rim: 0.1 }, 1024);
    g.add(m, shadedModel((b) => b.torus(r, 0.022, { rx: PI / 2, color: '#8a6fff', top: '#d0c0ff', finish: 'gloss', seg: 80 }), false));
    return g;
  },
};

/* ================= 15. the tulips ================= */

const TULIP = ['#ff3f5e', '#ffd02e', '#ff7fc0', '#ff8a2e', '#b25bff', '#ffffff'];
function tulip(b: B, x: number, y: number, z: number, s: number, col: string) {
  b.cyl(0.02 * s, 0.025 * s, 0.3 * s, { x, y: y + 0.15 * s, z, color: '#3f9a4a', top: '#7fd070', seg: 6 });
  for (const k of [-1, 1]) b.sphere(0.13 * s, { x: x + k * 0.07 * s, y: y + 0.13 * s, z, sx: 0.28, sy: 1.15, sz: 0.5, rz: -k * 0.4, color: '#3f9a4a', top: '#8fe07a', seg: 7 });
  b.sphere(0.1 * s, { x, y: y + 0.36 * s, z, sy: 1.25, color: dark(col, 0.12), top: pale(col, 0.25), finish: 'satin', seg: 12 });
  for (let i = 0; i < 3; i++) b.cone(0.055 * s, 0.13 * s, { x: x + Math.cos(i * 2.1) * 0.05 * s, y: y + 0.47 * s, z: z + Math.sin(i * 2.1) * 0.05 * s, color: col, top: pale(col, 0.4), finish: 'satin', seg: 8 });
}
function windmill(s: Parameters<Theme['build']>[0], x: number, y: number, z: number, k: number, turn: number, speed: number) {
  const g = new THREE.Group();
  g.add(
    shadedModel((b) => {
      b.cyl(0.98, 1.12, 0.75, { y: 0.37, color: '#a8402e', top: '#d8684a', seg: 8 });
      for (let i = 0; i < 4; i++) b.cyl(1.0 - i * 0.02, 1.02, 0.03, { y: 0.16 + i * 0.17, color: '#f0c0a0', seg: 8 });
      b.cyl(0.62, 0.95, 1.9, { y: 1.7, color: '#3f6a4a', top: '#6aa870', seg: 8 });
      b.cyl(1.3, 1.3, 0.07, { y: 0.8, color: '#8a5a36', top: '#d8a870', seg: 20 });
      b.torus(1.28, 0.03, { y: 1.08, rx: PI / 2, color: '#ffffff', seg: 30 });
      for (let i = 0; i < 16; i++) b.cyl(0.022, 0.022, 0.3, { x: Math.cos((i / 16) * TAU) * 1.28, y: 0.95, z: Math.sin((i / 16) * TAU) * 1.28, color: '#ffffff', seg: 6 });
      b.sphere(0.72, { y: 2.66, sy: 0.85, theta: [0, PI / 2], color: '#7a4a2c', top: '#c08a54', finish: 'fabric', seg: 24 });
      b.box(0.4, 0.62, 0.08, { y: 0.31, z: 1.04, color: '#1f7a5a', top: '#3fae80', r: 0.03 });
      b.box(0.5, 0.06, 0.06, { y: 2.72, z: 0.66, color: '#ffffff', r: 0.01 });
    }),
    unlit(model((b) => { for (const py of [1.45, 2.1]) b.box(0.24, 0.3, 0.05, { y: py, z: 0.86 - (py - 1.45) * 0.2, rx: -0.17, color: '#ffe6a0', top: '#fff8dc', r: 0.02 }); })),
  );
  const sails = new THREE.Group();
  sails.add(
    shadedModel((b) => {
      b.sphere(0.13, { color: '#c0392b', top: '#ff8a6a', finish: 'gloss', seg: 14 });
      for (let i = 0; i < 4; i++)
        b.within(1, [0, 0, 0], (m) => {
          const a = i * (PI / 2);
          const at = (r: number, q: number): [number, number] => [Math.cos(a) * r - Math.sin(a) * q, Math.sin(a) * r + Math.cos(a) * q];
          const bar = (r: number, q: number, w: number, h: number, col: string, top: string) => { const [px, py] = at(r, q); m.box(w, h, 0.035, { x: px, y: py, rz: a, color: col, top, r: 0.008 }); };
          bar(0.98, 0, 1.9, 0.075, '#7a4a2c', '#b88050');
          bar(1.12, 0.17, 1.5, 0.28, '#f0e0c8', '#fffdf4');
          for (let n = 0; n < 6; n++) bar(0.45 + n * 0.28, 0.16, 0.025, 0.34, '#a8522e', '#d8804a');
          bar(1.12, 0.32, 1.52, 0.035, '#c0392b', '#ff7a5a');
        });
    }),
  );
  sails.position.set(0, 2.72, 0.82);
  g.add(sails);
  s.add(g, x, y, z, turn, k);
  s.take(x, z, 1.25 * k);
  s.tick((t) => (sails.rotation.z = -t * speed));
  return g;
}
const tulips: Theme = {
  music: 'dr2',
  sky: { top: '#3f9fe8', horizon: '#dff4ff', glsl: 'float cl=smoothstep(.46,.74,fbm(s*vec2(1.1,2.4)+t*.025)); k=mix(k,vec3(1.),cl*.9*smoothstep(.02,.2,h));' },
  light: { key: '#fff3d6', power: 2.6, from: [-5.5, 10, 4], up: '#e8f8ff', down: '#8fc070', soft: 1.3, fill: '#a8d8ff', rim: '#fff0c0', env: 0.48 },
  ground: {
    y: -0.5,
    colors: ['#58b24e', '#3fa0e0', '#9fe4ff', '#ffffff'],
    from: 12,
    // the land of stripes: beds of flowers, and a ditch of water around the course
    glsl: `vec2 q=vec2(p.x*.9-p.y*.28,p.x*.28+p.y*.9); float row=q.x/.62; float id=floor(row); float f=abs(fract(row)-.5);
float h=mod(id,6.); vec3 fl=h<1.?vec3(1.,.16,.25):h<2.?vec3(1.,.76,.1):h<3.?vec3(1.,.42,.7):h<4.?vec3(1.,.46,.1):h<5.?vec3(.62,.28,.95):vec3(1.,.97,.95);
vec2 g=vec2(fract(row)*.62,q.y)*7.; g.x+=sin(t*1.4+p.y*.8)*.16; vec2 gi=floor(g); vec2 o=hash2(gi+id*7.)*.4+.3; float b2=smoothstep(.36,.22,length(fract(g)-o)); vec3 bed=mix(a*.72,fl,b2); bed+=vec3(1.)*smoothstep(.13,.04,length(fract(g)-o+vec2(.08,.1)))*.22;
vec3 k=mix(bed,a*(.85+.3*noise(p*8.)),smoothstep(.38,.44,f));
float w=d-.42; float bank=smoothstep(.1,.0,abs(w-.95)); vec3 wa=mix(c,b,smoothstep(0.,.8,w+noise(p*1.4+t*.1)*.3)); vec2 v=cells(p*1.5+t*.1,t); wa+=smoothstep(.16,.0,v.y-v.x)*.3; wa*=1.-.2*smoothstep(.9,.1,land(p-vec2(.4,.4))); k=mix(wa,k,smoothstep(.93,.99,w)); k=mix(k,a*1.15,bank*.8); return k;`,
  },
  land: {
    edge: 0.14,
    paint(g, c) {
      const rnd = mulberry32(15);
      fillAll(g, c, '#86d45e');
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#93de69' : '#7ccb56'; g.fillRect(-4, c.box.z0 + i * 0.68, 8, 0.68); }
      specks(g, c, rnd, 900, ['#a3e878', '#70bf4e'], 0.015, 0.035);
      // the bridge: bricks
      g.save();
      g.beginPath();
      g.rect(-2, -0.95, 4, 2.9);
      g.clip();
      g.fillStyle = '#b8543a';
      g.fillRect(-2, -1, 4, 3);
      for (let j = 0; j < 22; j++) for (let i = -9; i < 9; i++) { g.fillStyle = ['#e0805a', '#d06f4c', '#ea946c', '#c86444'][Math.floor(rnd() * 4)]; g.fillRect(i * 0.3 + (j % 2) * 0.15 + 0.012, -1 + j * 0.14 + 0.01, 0.276, 0.118); }
      g.restore();
      for (const z of [-0.95, 1.95]) { g.fillStyle = '#fff2dc'; g.fillRect(-2, z - 0.05, 4, 0.1); }
      // wooden shoes walked here
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(70,140,50,.5)'; g.beginPath(); g.ellipse(-1.1 + (i % 2) * 0.28 + i * 0.16, 3.7 - i * 0.28, 0.07, 0.13, 0.3, 0, TAU); g.fill(); }
      for (let i = 0; i < 46; i++) { const [x, z] = [lerp(c.box.x0, c.box.x1, rnd()), lerp(c.box.z0, c.box.z1, rnd())]; if (c.field(x, z) > -0.35 || (z < 2.1 && z > -1.1)) continue; g.fillStyle = '#ffffff'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.05) * 0.05, z + Math.sin(k * 1.05) * 0.05, 0.036, 0.024, k * 1.05, 0, TAU); g.fill(); } g.fillStyle = '#ffc62e'; g.beginPath(); g.arc(x, z, 0.028, 0, TAU); g.fill(); }
    },
    side: { out: (t) => 0.14 + t * 0.2, colors: ['#70bf4e', '#a8764a', '#8a5a3a'], rows: 5 },
  },
  rim: {
    r: 0.14,
    lift: 0.11,
    long: 0.46,
    wob: (i) => 0.95 + Math.sin(i * 1.3) * 0.1,
    paint(g) {
      const rnd = mulberry32(2);
      g.fillStyle = '#3f9a42';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 150; i++) { g.fillStyle = ['#57b650', '#74cf60', '#348a3c'][i % 3]; g.beginPath(); g.ellipse(rnd() * 128, rnd() * 128, 8, 5, rnd() * 3, 0, TAU); g.fill(); }
    },
  },
  ball: '#ff7a1a',
  flag: '#ff7a1a',
  tee: ['#2b62c9', '#ffffff'],
  wall: 0.35,
  dust: '#eaffc8',
  wind: '#ffffff',
  hero: [-1.2, 2.5, -7.4],
  build(s) {
    const { c, rnd } = s;
    s.group.add(shadedModel((b) => along(c, 0.34, (x, y, z, _a, i) => tulip(b, x, y + 0.12, z, 0.72 + (i % 3) * 0.08, TULIP[Math.floor(i / 2) % 6]), 0.16)));
    windmill(s, -3.55, -0.5, -5.4, 1.0, 0.85, 1.9);
    windmill(s, 1.6, -0.5, -8.6, 0.9, -0.12, 0.8);
    windmill(s, 3.9, -0.5, 1.2, 0.6, -0.6, 1.1);
    // a little Dutch house or three
    [['#d8524a', '#ffffff', -1.25, -7.9], ['#2b62c9', '#fff2dc', -0.2, -8.1], ['#e8a03a', '#ffffff', 3.55, -6.9]].forEach(([wall, trim, x, z]) => {
      const g = new THREE.Group();
      g.add(
        shadedModel((b) => {
          b.box(0.95, 1.5, 0.8, { y: 0.75, color: dark(wall as string, 0.2), top: wall as string, r: 0.02 });
          // a gable in steps
          for (let i = 0; i < 4; i++) b.box(0.95 - i * 0.24, 0.2, 0.14, { y: 1.58 + i * 0.18, z: 0.35, color: trim as string, r: 0.01 });
          b.box(0.86, 0.5, 0.7, { y: 1.62, color: '#7a3a34', r: 0.03 });
          b.box(0.28, 0.5, 0.06, { x: -0.2, y: 0.26, z: 0.4, color: '#1f6a4a', r: 0.02 });
          for (const [px, py] of [[0.2, 0.5], [-0.22, 1.05], [0.22, 1.05]]) b.box(0.26, 0.34, 0.05, { x: px, y: py, z: 0.4, color: '#ffffff', r: 0.01 });
        }),
        unlit(model((b) => { for (const [px, py] of [[0.2, 0.5], [-0.22, 1.05], [0.22, 1.05]]) b.box(0.19, 0.27, 0.03, { x: px, y: py, z: 0.425, color: '#9fd8ff', top: '#e8fbff', r: 0.005 }); })),
      );
      s.add(g, x as number, -0.5, z as number, 0, 1.1);
      s.take(x as number, z as number, 0.7);
    });
    // cows, a bicycle, and a boat full of flowers
    for (const [i, [x, z, a]] of [[-3.1, 0.7, 0.4], [3.35, 4.6, 2.7]].entries()) {
      s.take(x, z, 0.65);
      const cow = s.add(
        shadedModel((b) => {
          b.sphere(0.42, { y: 0.58, sx: 1.35, sy: 0.95, color: '#e4e0ea', top: '#ffffff', finish: 'satin', seg: 22 });
          for (const [px, py, pz, r] of [[-0.2, 0.75, 0.25, 0.2], [0.22, 0.7, -0.26, 0.22], [0.1, 0.9, 0.12, 0.16]]) b.sphere(r, { x: px, y: py, z: pz, sy: 0.85, color: '#2a2038', top: '#4a3f5c', finish: 'satin', seg: 12 });
          b.sphere(0.25, { x: 0.6, y: 0.85, color: '#e4e0ea', top: '#ffffff', finish: 'satin', seg: 18 });
          b.sphere(0.17, { x: 0.78, y: 0.76, sy: 0.8, color: '#ffa8b8', top: '#ffd0d8', finish: 'satin', seg: 14 });
          for (const k of [-1, 1]) { b.sphere(0.1, { x: 0.53, y: 0.98, z: k * 0.25, sy: 0.5, sz: 1.3, color: '#2a2038', seg: 10 }); b.sphere(0.035, { x: 0.79, y: 0.92, z: k * 0.1, color: '#1a1026', finish: 'gloss', seg: 8 }); for (const q of [-0.3, 0.32]) b.cyl(0.08, 0.07, 0.42, { x: q, y: 0.2, z: k * 0.2, color: '#f4f0f8', seg: 10 }); }
          b.sphere(0.08, { x: 0.5, y: 0.62, z: 0.16, color: '#ffc62e', finish: 'metal', seg: 10 });
        }),
        x, -0.5, z, a, 0.92,
      );
      s.tick((t) => (cow.rotation.z = Math.sin(t * 0.8 + i * 3) * 0.03));
    }
    const boat = s.add(shadedModel((b) => { b.sphere(0.7, { sx: 1.25, sy: 0.5, sz: 0.5, theta: [PI / 2, PI / 2], y: 0.28, color: '#2b62c9', top: '#6aa0ff', finish: 'gloss', seg: 22 }); b.box(1.5, 0.05, 0.6, { y: 0.28, color: '#fff2dc', r: 0.02 }); for (let i = 0; i < 26; i++) tulip(b, -0.6 + (i % 9) * 0.15, 0.27, (Math.floor(i / 9) - 1) * 0.17, 0.72, TULIP[i % 6]); }), -2.2, -0.48, 0.95, 0.9, 0.8);
    s.take(-2.2, 0.95, 0.7);
    s.tick((t) => { boat.position.y = -0.48 + Math.sin(t * 1.3) * 0.03; boat.rotation.z = Math.sin(t * 1.1) * 0.04; });
    s.scatter(16, 0.3, (i) => shadedModel((b) => { for (let k = 0; k < 7; k++) tulip(b, (rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5, 1 + rnd() * 0.5, TULIP[i % 6]); }), { gap: 1.4, far: 2.6 });
    s.group.add(drift(c, s.time, { n: 70, colors: ['#ff8fb8', '#ffe27a', '#ffffff'], size: 0.1, speed: -0.25, sway: 1.1, high: 4, low: -0.3, soft: false }));
  },
  // a very big cheese
  seat: () =>
    shadedModel((b) => {
      b.cyl(0.86, 0.86, 0.5, { y: -0.27, color: '#e09a1e', top: '#ffce4a', finish: 'gloss', seg: 40 });
      for (const y of [-0.03, -0.51]) b.torus(0.82, 0.055, { y, rx: PI / 2, color: '#f0ac2a', top: '#ffdc6a', finish: 'gloss', seg: 40 });
      b.cyl(0.4, 0.4, 0.02, { y: 0.0, color: '#d8433a', top: '#ff6a5a', finish: 'satin', seg: 30 });
      for (const [a, y, r] of [[1.2, -0.2, 0.09], [1.75, -0.36, 0.07], [2.2, -0.2, 0.1], [0.7, -0.34, 0.08]]) b.sphere(r, { x: Math.cos(a) * 0.85, y, z: Math.sin(a) * 0.85, color: '#b87410', seg: 12 });
    }),
  // an enormous wooden shoe
  spool: (r) =>
    shadedModel((b) => {
      b.sphere(r * 0.98, { y: 0.16, sy: 0.72, sx: 0.78, sz: 1.06, color: '#e0a02a', top: '#ffd76a', finish: 'gloss', seg: 26 });
      b.sphere(r * 0.5, { y: 0.24, z: r * 0.84, sx: 0.8, sy: 0.9, color: '#e0a02a', top: '#ffe48a', finish: 'gloss', seg: 18 });
      b.cyl(r * 0.52, r * 0.5, 0.04, { y: 0.37, z: -r * 0.3, color: '#7a4a14', seg: 22 });
      b.torus(r * 0.52, 0.03, { y: 0.375, z: -r * 0.3, rx: PI / 2, color: '#fff0b0', seg: 24 });
      tulip(b, 0, 0.3, -r * 0.3, 1.1, '#ff3f5e');
      tulip(b, 0.08, 0.28, -r * 0.5, 0.95, '#ff7fc0');
    }),
};

export const THEMES_C: Theme[] = [bowling, pirates, mushrooms, record, tulips];
