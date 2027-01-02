/** Worlds 21 to 25: the sushi bar, the cherry trees, the pixels, the temple in the jungle and the fun fair. */
import * as THREE from 'three';
import { lerp, mulberry32 } from '../../core/util';
import { TAU, V, along, dark, drift, fillAll, glow, halo, letters, mix, model, outline, pale, pool, shaded, specks, unlit } from './kit';
import { PI, bob, catFace, plateau, shadedModel, sign, write, type B } from './props';
import type { Theme } from './theme';
import { palm } from './themesA';

/* ================= 21. the sushi bar ================= */

const rice = (b: B, x: number, y: number, z: number, w: number, h: number, d: number, seed: number) => {
  const r = mulberry32(seed);
  b.box(w, h, d, { x, y, z, color: '#e4e0ec', top: '#ffffff', r: Math.min(w, h, d) * 0.42, finish: 'satin' });
  for (let i = 0; i < 40; i++) { const a = r() * TAU; b.sphere(0.024, { sy: 2, seg: 5,  x: x + Math.cos(a) * w * 0.47, y: y + (r() - 0.45) * h * 0.8, z: z + Math.sin(a) * d * 0.47, rz: r() * 3, rx: r() * 3, color: '#f4f2f8', top: '#ffffff', finish: 'satin' }); }
};
/** lies along x */
function nigiri(b: B, x: number, y: number, z: number, s: number, kind: number, turn = 0) {
  b.within(s, [x, y, z], (m) => {
    rice(m as B, 0, 0.14, 0, 0.72, 0.28, 0.36, kind + 3);
    const col = ['#ff7a4a', '#e83a50', '#ffce4a', '#ffb0a0'][kind % 4];
    m.sphere(0.45, { y: 0.28, sx: 1.0, sy: 0.3, sz: 0.5, color: dark(col, 0.08), top: pale(col, 0.15), finish: 'gloss', seg: 22 });
    if (kind % 4 !== 2) for (let i = -2; i < 3; i++) m.box(0.035, 0.02, 0.4, { x: i * 0.14, y: 0.405 - Math.abs(i) * 0.02, ry: 0.45, rz: -i * 0.1, color: pale(col, 0.6), r: 0.008, finish: 'gloss' });
    else m.box(0.15, 0.36, 0.42, { y: 0.2, color: '#1f3a2e', r: 0.03 });
  }, turn);
}
function maki(b: B, x: number, y: number, z: number, r: number, kind: number) {
  const h = r * 1.15;
  b.cyl(r, r, h, { x, y: y + h / 2, z, color: '#16302a', top: '#2f5a48', finish: 'satin', seg: 30 });
  b.cyl(r * 0.9, r * 0.9, 0.03, { x, y: y + h + 0.005, z, color: '#ffffff', seg: 28 });
  for (let i = 0; i < 24; i++) { const q = r * (0.55 + (i % 3) * 0.14); b.sphere(0.026, { sy: 2, seg: 5,  x: x + Math.cos(i * 2.4) * q, y: y + h + 0.02, z: z + Math.sin(i * 2.4) * q, rx: PI / 2, rz: i, color: '#f0eef6', top: '#ffffff' }); }
  const col = ['#ff7a4a', '#7fd05a', '#e83a50', '#ffce4a'];
  for (let k = 0; k < 3; k++) b.sphere(r * 0.24, { x: x + Math.cos(k * 2.1) * r * 0.2, y: y + h + 0.01, z: z + Math.sin(k * 2.1) * r * 0.2, sy: 0.35, color: col[(kind + k) % 4], top: pale(col[(kind + k) % 4], 0.3), finish: 'gloss', seg: 12 });
}
const dish = (b: B, x: number, y: number, z: number, r: number, col: string) => { b.lathe([[0.001, 0], [r * 0.55, 0], [r * 0.95, 0.07], [r, 0.1], [r * 0.93, 0.1], [r * 0.55, 0.045], [0.001, 0.045]], { x, y, z, color: dark(col, 0.1), top: pale(col, 0.3), finish: 'gloss', seg: 32 }); b.torus(r * 0.97, 0.018, { x, y: y + 0.1, z, rx: PI / 2, color: '#ffffff', finish: 'gloss', seg: 32 }); };
function lantern(b: B, x: number, y: number, z: number, r: number, col: string) {
  for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * PI; b.torus(r * (0.35 + Math.sin(a) * 0.62), r * 0.16, { x, y: y + Math.cos(a) * r * 1.15, z, rx: PI / 2, color: col, top: pale(col, 0.3), seg: 24 }); }
  for (const k of [-1, 1]) b.cyl(r * 0.45, r * 0.45, r * 0.22, { x, y: y + k * r * 1.2, z, color: '#2a1a2a', seg: 18 });
}
const sushi: Theme = {
  music: 'dr0',
  sky: { top: '#3a1a3a', horizon: '#e86a4a', glsl: 'vec2 q=s*vec2(1.6,2.4); vec2 f=fract(q)-.5; k+=vec3(1.,.5,.25)*exp(-length(f)*7.)*.35;' },
  light: { key: '#ffe4c4', power: 2.2, from: [-4.5, 10, 4], up: '#ffe0d0', down: '#a85a4a', soft: 1.25, fill: '#9ad0ff', rim: '#ffb080', env: 0.5 },
  ground: {
    y: -0.5,
    colors: ['#2f8fa8', '#206a88', '#ffffff', '#f0604a'],
    from: 11,
    // a table cloth with waves, as on old Japanese cloth
    glsl: `vec2 q=p*vec2(1.25,2.5); float row=floor(q.y); vec3 k=b; float best=9.; for(int i=0;i<3;i++){ float rr=row+float(i); vec2 c0=vec2(floor(q.x+.5*mod(rr,2.))+.5-.5*mod(rr,2.),rr); vec2 f=(q-c0)*vec2(1.,.5); float l=length(f); if(l<.5){ float ring=abs(fract(l*7.)-.5); k=mix(b,a,.6+.4*hash(c0)); k=mix(k,c,smoothstep(.34,.44,ring)*.55); k=mix(k,b*.8,smoothstep(.46,.5,l)); break; } }
k*=.94+.1*noise(p*30.); k*=1.-.42*smoothstep(1.,.1,land(p-vec2(.4,.4))); return k;`,
  },
  land: {
    edge: 0.13,
    mat: { rough: 0.4 },
    paint(g, c) {
      const rnd = mulberry32(21);
      for (let i = -9; i < 9; i++) { const x = i * 0.42; g.fillStyle = mix('#f0bc78', '#ffdba0', rnd()); g.fillRect(x, c.box.z0 - 1, 0.42, 13); g.strokeStyle = 'rgba(206,140,72,.4)'; g.lineWidth = 0.014; for (let k = 0; k < 4; k++) { const a = x + 0.05 + rnd() * 0.32; g.beginPath(); g.moveTo(a, c.box.z0); for (let z = c.box.z0; z < c.box.z1; z += 0.5) g.lineTo(a + Math.sin(z * 1.1 + k * 2 + i) * 0.03, z); g.stroke(); } g.fillStyle = 'rgba(176,110,52,.45)'; g.fillRect(x, c.box.z0 - 1, 0.016, 13); }
      // a big red sun with a wave in front of it
      g.save();
      g.globalAlpha = 0.9;
      g.fillStyle = '#f0604a';
      g.beginPath();
      g.arc(-0.6, 3.1, 0.62, 0, TAU);
      g.fill();
      g.restore();
      letters(g, '寿司', -0.6, 3.12, 0.5, '#fff0dc', 0, '900 100px "Yu Gothic", "Noto Sans JP", system-ui, sans-serif');
      outline(g, c, -0.24);
      g.strokeStyle = '#d8503a';
      g.lineWidth = 0.05;
      g.stroke();
    },
    side: { out: (t) => 0.18 + t * 0.06, colors: ['#8a2a30', '#5a1a28', '#3a1020'], rows: 3, mat: { rough: 0.25 } },
  },
  rim: {
    r: 0.14,
    lift: 0.11,
    long: 0.9,
    mat: { rough: 0.2, rim: 0.35 },
    paint(g) { g.fillStyle = '#c8303a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffcf6a'; for (const y of [10, 16]) g.fillRect(0, y, 128, 2.5); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(20, 0, 10, 128); },
  },
  ball: '#ff8fa8',
  flag: '#d8303f',
  basket: ['#2a1a2a', '#c8303a', '#ffffff'],
  tee: ['#1f8a6a', '#ffffff'],
  wall: 0.55,
  dust: '#fff0d0',
  hero: [0.9, 2.6, -7.0],
  build(s) {
    const { c } = s;
    s.group.add(shadedModel((b) => along(c, 1.3, (x, y, z) => b.sphere(0.085, { x, y: y + 0.27, z, color: '#e0a02a', top: '#ffe88a', finish: 'metal', seg: 14 }))));
    // the cat that waves: it brings luck
    const neko = new THREE.Group();
    const arm = new THREE.Group();
    neko.add(
      shadedModel((b) => {
        const w = { color: '#e4dcea', top: '#ffffff', finish: 'gloss' as const };
        b.cyl(1.25, 1.35, 0.3, { y: 0.15, color: '#c8303a', top: '#ff6a62', finish: 'gloss', seg: 40 });
        b.sphere(1.0, { y: 1.05, sy: 0.98, sz: 0.9, ...w, seg: 34 });
        b.sphere(0.95, { y: 2.3, sy: 0.84, sz: 0.88, ...w, seg: 36 });
        for (const k of [-1, 1]) { b.cone(0.33, 0.52, { x: k * 0.6, y: 3.05, rz: -k * 0.35, sz: 0.55, ...w, seg: 18 }); b.cone(0.2, 0.34, { x: k * 0.6, y: 3.02, z: 0.1, rz: -k * 0.35, sz: 0.5, color: '#ff8a9a', seg: 16 }); b.sphere(0.34, { x: k * 0.52, y: 0.42, z: 0.72, sz: 1.2, ...w, seg: 18 }); b.sphere(0.1, { x: k * 0.55, y: 2.08, z: 0.72, sy: 0.6, sz: 0.4, color: '#ffb0bc', seg: 12 }); }
        // content eyes, whiskers, a nose
        for (const k of [-1, 1]) b.tube([V(k * 0.18, 2.34, 0.82), V(k * 0.33, 2.47, 0.77), V(k * 0.48, 2.34, 0.73)], 0.035, { color: '#2a1a2a', seg: 12 });
        for (const k of [-1, 1]) for (const q of [-1, 0, 1]) b.tube([V(k * 0.55, 2.14 + q * 0.07, 0.72), V(k * 0.92, 2.17 + q * 0.14, 0.62)], 0.014, { color: '#2a1a2a', seg: 3 });
        b.sphere(0.07, { y: 2.19, z: 0.86, sy: 0.7, color: '#ff6a7a', finish: 'gloss', seg: 10 });
        b.torus(0.66, 0.085, { y: 1.68, rx: PI / 2, color: '#d8303f', finish: 'gloss', seg: 32 });
        b.sphere(0.17, { y: 1.52, z: 0.68, color: '#e8a82a', top: '#fff08a', finish: 'metal', seg: 18 });
        // the coin it holds
        b.cyl(0.42, 0.42, 0.1, { x: 0.28, y: 0.98, z: 0.9, rx: PI / 2 - 0.1, sx: 0.72, color: '#e8a82a', top: '#ffe87a', finish: 'metal', seg: 28 });
        b.sphere(0.2, { x: 0.68, y: 0.95, z: 0.8, ...w, seg: 14 });
      }),
      arm,
    );
    arm.position.set(-0.85, 1.55, 0.25);
    arm.add(shadedModel((b) => { b.capsule(0.22, 0.75, { x: -0.1, y: 0.5, color: '#e4dcea', top: '#ffffff', finish: 'gloss' }); b.sphere(0.27, { x: -0.1, y: 1.05, z: 0.08, color: '#f0eaf4', top: '#ffffff', finish: 'gloss', seg: 18 }); for (const k of [-0.11, 0, 0.11]) b.sphere(0.05, { x: -0.1 + k, y: 1.1, z: 0.32, color: '#ff8a9a', seg: 8 }); }));
    s.add(neko, 1.35, -0.5, -7.15, -0.1, 0.82);
    s.take(1.35, -7.15, 1.35);
    s.tick((t) => (arm.rotation.x = 0.25 + Math.sin(t * 3.2) * 0.42));
    // lanterns on a rope
    const lamps = [-3.0, -1.9, -0.8, 3.1].map((x, i) => {
      const g = new THREE.Group().add(unlit(model((b) => lantern(b, 0, 0, 0, 0.36, i % 2 ? '#ff8a4a' : '#f0453a'))), glow('#ff8a4a', 2.1, V(0, 0, 0.2), 0.45));
      s.add(g, x, 1.5 - Math.abs(Math.sin(x)) * 0.15, -7.4);
      return g;
    });
    s.tick((t) => lamps.forEach((l, i) => (l.rotation.z = Math.sin(t * 1.2 + i) * 0.08)));
    // plates of sushi on the move: they go round on the belts
    const plates = Array.from({ length: 5 }, (_, i) => s.add(shadedModel((b) => { dish(b, 0, 0, 0, 0.44, ['#2f8fa8', '#f0a83a', '#8a5bd0', '#3fa86a', '#e85a7a'][i]); if (i % 2) { maki(b, -0.15, 0.05, 0.05, 0.15, i); maki(b, 0.16, 0.05, -0.08, 0.15, i + 1); } else nigiri(b, 0, 0.04, 0, 0.82, i, 0.5); })));
    // (next to the course, where nobody rolls)
    s.tick((t) => plates.forEach((p, i) => { const right = i % 2 === 0; const u = (t * 0.05 + i * 0.37) % 1; p.position.set(right ? 3.15 : -3.15, -0.42, 5.6 - u * 10.5); p.scale.setScalar(Math.min(1, Math.min(u, 1 - u) * 14) + 0.001); p.rotation.y = t * 0.2 + i; }));
    s.add(shadedModel((b) => { for (const x of [-3.15, 3.15]) { b.box(0.95, 0.07, 11.5, { x, y: -0.47, z: 0.2, color: '#3a3448', top: '#6a6480', r: 0.03, finish: 'gloss' }); for (let z = -5.3; z < 6; z += 0.42) b.box(0.84, 0.02, 0.05, { x, y: -0.43, z, color: '#8a84a0', r: 0.005 }); } }), 0, 0, 0);
    for (let z = -5.6; z < 6; z += 0.9) { s.take(-3.15, z, 0.6); s.take(3.15, z, 0.6); }
    // soy sauce, tea, ginger and chopsticks
    s.add(shadedModel((b) => { b.lathe([[0.001, 0], [0.4, 0], [0.46, 0.3], [0.4, 0.75], [0.2, 0.98], [0.17, 1.15], [0.001, 1.15]], { color: '#3a1410', top: '#8a3a22', finish: 'gloss', seg: 32 }); b.cyl(0.24, 0.24, 0.16, { y: 1.22, color: '#d8303f', top: '#ff7a70', finish: 'gloss', seg: 24 }); b.cone(0.07, 0.24, { x: 0.26, y: 1.25, rz: -PI / 2, color: '#d8303f', finish: 'gloss', seg: 10 }); b.box(0.5, 0.4, 0.05, { y: 0.45, z: 0.42, color: '#fff6e4', r: 0.02 }); b.sphere(0.11, { y: 0.45, z: 0.45, sz: 0.2, color: '#d8303f', seg: 16 }); }), -2.05, -0.5, -6.5, 0.2, 1.15);
    s.take(-2.05, -6.5, 0.7);
    for (const [x, z, k] of [[1.65, 4.35, 0], [-2.35, 3.85, 1]]) { s.take(x, z, 0.7); s.add(shadedModel((b) => { dish(b, 0, 0, 0, 0.72, k ? '#3fa86a' : '#e8e0f0'); if (k) { maki(b, -0.27, 0.06, 0.1, 0.2, 0); maki(b, 0.16, 0.06, 0.28, 0.2, 1); maki(b, 0.1, 0.06, -0.24, 0.2, 2); } else { nigiri(b, -0.02, 0.05, -0.2, 0.92, 0, 0.2); nigiri(b, 0.05, 0.05, 0.24, 0.92, 1, 0.2); for (let i = 0; i < 9; i++) b.sphere(0.08, { x: 0.5 + Math.cos(i) * 0.06, y: 0.1 + (i % 3) * 0.05, z: Math.sin(i) * 0.08, sy: 0.5, color: '#ff9ab0', top: '#ffd8e0', finish: 'gloss', seg: 8 }); } }), x, -0.5, z); }
    s.add(shadedModel((b) => { for (const q of [-0.09, 0.09]) { b.cyl(0.05, 0.03, 3.2, { x: q, y: 0.14, rx: PI / 2 + 0.02, rz: q * 0.3, color: '#8a2a30', top: '#e85a4a', finish: 'gloss', seg: 10 }); b.cyl(0.052, 0.052, 0.3, { x: q * 1.35, y: 0.16, z: -1.5, rx: PI / 2, color: '#ffcf6a', finish: 'gloss', seg: 10 }); } b.sphere(0.16, { y: 0.0, z: 0.5, sx: 1.6, color: '#f0eaf4', finish: 'gloss', seg: 14 }); }), 2.35, -0.48, 3.35, -0.25, 0.01);
    s.scatter(9, 0.34, (i) => shadedModel((b) => { if (i % 3 === 0) { b.lathe([[0.001, 0.02], [0.2, 0.02], [0.26, 0.14], [0.27, 0.44], [0.23, 0.44], [0.22, 0.34], [0.001, 0.34]], { color: '#3fa88a', top: '#a8ecd0', finish: 'gloss', seg: 24 }); b.cyl(0.22, 0.22, 0.02, { y: 0.36, color: '#9ac04a', finish: 'gloss', seg: 20 }); } else if (i % 3 === 1) maki(b, 0, 0, 0, 0.3, i); else nigiri(b, 0, 0, 0, 0.95, i, i); }), { gap: 0.45, far: 1.5, y: -0.5 });
    s.group.add(drift(c, s.time, { n: 46, colors: ['#ffffff', '#ffe0c0'], size: 0.16, speed: 0.35, sway: 0.5, add: true, high: 3, low: 0 }));
  },
  // an enormous salmon nigiri
  seat: () => shadedModel((b) => nigiri(b, 0, -0.83, 0, 2.05, 0, 0.25)),
  button: (r, i) => shadedModel((b) => maki(b, 0, 0, 0, r * 1.04, i * 2)),
  ribbon(g) {
    g.fillStyle = '#4a4460';
    g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 32) { g.fillStyle = '#5c5678'; g.fillRect(8, y + 3, 112, 26); g.fillStyle = '#3a3450'; g.fillRect(8, y + 29, 112, 3); }
    g.fillStyle = '#c8303a';
    g.fillRect(0, 0, 8, 128);
    g.fillRect(120, 0, 8, 128);
    g.strokeStyle = '#ffcf6a';
    g.lineWidth = 9;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(44, 78);
    g.lineTo(64, 54);
    g.lineTo(84, 78);
    g.stroke();
  },
};

/* ================= 22. the cherry trees ================= */

function cherry(s: Parameters<Theme['build']>[0], x: number, y: number, z: number, k: number, seed: number) {
  const r = mulberry32(seed);
  const g = new THREE.Group();
  const crown = new THREE.Group();
  const ends: THREE.Vector3[] = [];
  g.add(shadedModel((b) => {
    const o = { color: '#5a3040', top: '#a87080', finish: 'satin' as const };
    b.tube([V(0, -0.1, 0), V(0.08, 0.5, 0), V(-0.06, 1.0, 0.03), V(0.05, 1.45, 0)], 0.19, { ...o, seg: 16 });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + r(); const e = V(Math.cos(a) * 0.75, 1.75 + r() * 0.35, Math.sin(a) * 0.65); ends.push(e); b.tube([V(0, 1.15, 0), V(Math.cos(a) * 0.35, 1.45, Math.sin(a) * 0.3), e], 0.085, { ...o, seg: 10 }); }
    for (let i = 0; i < 5; i++) b.sphere(0.13, { x: Math.cos(i * 1.25) * 0.2, y: 0, z: Math.sin(i * 1.25) * 0.2, sy: 0.5, ...o, seg: 8 });
  }), crown);
  ends.push(V(0, 2.25, 0));
  crown.add(shadedModel((b) => {
    for (const e of ends) for (let i = 0; i < 7; i++) { const a = r() * TAU; const q = r() * 0.42; const col = ['#ff8fb8', '#ffa8c8', '#ff7aa8'][Math.floor(r() * 3)]; b.sphere(0.27 + r() * 0.14, { x: e.x + Math.cos(a) * q, y: e.y + (r() - 0.35) * 0.4, z: e.z + Math.sin(a) * q, sy: 0.85, color: dark(col, 0.1), top: '#fff0f6', finish: 'fabric', seg: 12 }); }
    for (let i = 0; i < 46; i++) { const e = ends[i % ends.length]; const a = i * 2.4; b.sphere(0.055, { x: e.x + Math.cos(a) * 0.5, y: e.y + 0.1 + (i % 5) * 0.07, z: e.z + Math.sin(a) * 0.5, color: '#ffffff', top: '#ffffff', seg: 6 }); }
  }));
  s.add(g, x, y, z, seed, k);
  s.take(x, z, 0.75 * k);
  s.tick((t) => crown.rotation.set(Math.sin(t * 0.9 + seed) * 0.02, 0, Math.cos(t * 0.8 + seed) * 0.025));
}
function stoneLamp(b: B, x: number, y: number, z: number, k: number) {
  const o = { color: '#8a8aa0', top: '#dcdce8', finish: 'satin' as const };
  b.within(k, [x, y, z], (m) => { m.cyl(0.24, 0.28, 0.1, { y: 0.05, ...o, seg: 6 }); m.cyl(0.1, 0.13, 0.36, { y: 0.27, ...o, seg: 14 }); m.cyl(0.24, 0.16, 0.1, { y: 0.49, ...o, seg: 6 }); for (let i = 0; i < 4; i++) m.box(0.06, 0.2, 0.06, { x: Math.cos(PI / 4 + i * (PI / 2)) * 0.18, y: 0.63, z: Math.sin(PI / 4 + i * (PI / 2)) * 0.18, ...o }); m.cone(0.36, 0.2, { y: 0.83, ...o, seg: 6 }); m.sphere(0.06, { y: 0.96, ...o, seg: 10 }); });
}
const blossom: Theme = {
  music: 'dr4',
  sky: { top: '#6a9fe8', horizon: '#ffe0ec', glsl: 'float cl=smoothstep(.44,.72,fbm(s*vec2(1.,3.)+t*.015)); k=mix(k,vec3(1.,.9,.95),cl*.85*smoothstep(.02,.2,h));' },
  light: { key: '#fff0e4', power: 2.3, from: [-5.5, 10, 4], up: '#ffe8f4', down: '#7aa88a', soft: 1.3, fill: '#a8d0ff', rim: '#ffc8dc', env: 0.48 },
  ground: {
    y: -0.95,
    colors: ['#8fe0cc', '#2f8a9a', '#ffc0d8', '#1f6a7e'],
    from: 11,
    // a pond with petals, rings and lily pads
    glsl: `float n=fbm(p*.5+t*.02); vec3 k=mix(a,b,smoothstep(.2,1.6,d+(n-.5)*1.6)); k=mix(k,e,smoothstep(2.,5.5,d)*.8); vec2 v=cells(p*.95+t*.05,t*.7); k+=smoothstep(.16,.0,v.y-v.x)*.17; vec2 rc=floor(p/2.6); vec2 rp=fract(p/2.6)-.3-hash2(rc)*.4; float rt=fract(t*.22+hash(rc)); k+=smoothstep(.03,.0,abs(length(rp)-rt*.32))*(1.-rt)*.35;
k*=1.-.3*smoothstep(1.1,.1,land(p-vec2(.45,.45)));
vec2 q=p*.75+vec2(.2,.5); vec2 id=floor(q); vec2 f=fract(q)-.5-(hash2(id)-.5)*.35; float h=hash(id+2.); float an=atan(f.y,f.x)+h*6.; float pad=smoothstep(.25,.235,length(f)*(1.+h*.5))*step(.16,abs(mod(an,6.283)-3.1))*step(.55,h); k=mix(k,mix(vec3(.3,.66,.34),vec3(.5,.84,.42),length(f)*3.),pad);
vec2 pq=p*3.6+vec2(t*.07,sin(p.x+t*.2)*.3); vec2 pi=floor(pq); vec2 pf=fract(pq)-.3-hash2(pi)*.4; float ph=hash(pi+8.)*6.28; pf=mat2(cos(ph),-sin(ph),sin(ph),cos(ph))*pf; k=mix(k,c,smoothstep(.13,.09,length(pf*vec2(1.,1.7)))*step(.5,hash(pi+1.))*.95); return k;`,
  },
  land: {
    edge: 0.18,
    paint(g, c) {
      const rnd = mulberry32(22);
      fillAll(g, c, '#9adf7a');
      specks(g, c, rnd, 1500, ['#aceb8a', '#86d068', '#bcf29a'], 0.02, 0.07);
      // the bridge: red lacquer and boards
      g.save();
      g.beginPath();
      g.rect(-2.5, -1.62, 5, 4.2);
      g.clip();
      g.fillStyle = '#9a2a30';
      g.fillRect(-3, -2, 6, 5);
      g.translate(0, 0.5);
      g.rotate(-0.277);
      for (let z = -3; z < 3; z += 0.235) { g.fillStyle = mix('#e0504a', '#f4745e', rnd()); g.fillRect(-2, z, 4, 0.215); g.fillStyle = 'rgba(255,220,190,.3)'; g.fillRect(-2, z, 4, 0.025); }
      g.restore();
      // the stones you step on
      for (const [x, z, r] of [[-1.15, 3.75, 0.3], [-1.35, 3.15, 0.26], [0.55, -2.35, 0.27], [0.95, -2.85, 0.3], [0.65, -3.3, 0.26]]) { g.fillStyle = '#7ab86a'; g.beginPath(); g.ellipse(x, z + 0.03, r * 1.14, r, 0.3, 0, TAU); g.fill(); g.fillStyle = '#d4d4e0'; g.beginPath(); g.ellipse(x, z, r, r * 0.86, 0.3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x - 0.05, z - 0.06, r * 0.6, r * 0.45, 0.3, 0, TAU); g.fill(); }
      // white sand, raked in rings
      const r = c.def.rugs![0];
      if (r.kind === 'pill') { g.fillStyle = '#d8ccb4'; g.beginPath(); g.arc(r.a[0], r.a[1], r.r + 0.05, 0, TAU); g.fill(); g.fillStyle = '#fff6e2'; g.beginPath(); g.arc(r.a[0], r.a[1], r.r, 0, TAU); g.fill(); g.strokeStyle = '#dccfb2'; g.lineWidth = 0.028; for (let q = 0.14; q < r.r; q += 0.1) { g.beginPath(); g.arc(r.a[0], r.a[1], q, 0, TAU); g.stroke(); } }
      // petals
      for (let i = 0; i < 240; i++) { const [x, z] = [lerp(c.box.x0, c.box.x1, rnd()), lerp(c.box.z0, c.box.z1, rnd())]; g.fillStyle = ['#ffb8d0', '#ffd8e6', '#ff9cc0'][i % 3]; g.save(); g.translate(x, z); g.rotate(rnd() * 6); g.beginPath(); g.ellipse(0, 0, 0.05, 0.028, 0, 0, TAU); g.fill(); g.restore(); }
    },
    side: { out: (t, p) => 0.14 + t * 0.2 + Math.sin(p.x * 6 + p.z * 6) * 0.03, colors: ['#86c86a', '#a89a94', '#8a8294', '#6a7a8a'], rows: 7 },
  },
  rim: {
    r: 0.14,
    lift: 0.1,
    long: 0.5,
    mat: { rough: 0.25, rim: 0.3 },
    paint(g) { g.fillStyle = '#d83a3e'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(22, 0, 12, 128); g.fillStyle = '#a82430'; g.fillRect(0, 0, 128, 5); },
  },
  ball: '#ffffff',
  flag: '#e84a7a',
  basket: ['#a8622e', '#ffdca0', '#ff8fb8'],
  tee: ['#ff8fb8', '#ffffff'],
  wall: 0.35,
  dust: '#ffe0ec',
  hero: [1.0, 3.1, -7.6],
  build(s) {
    const { c } = s;
    // posts with golden caps, as on every red bridge
    s.group.add(shadedModel((b) => along(c, 0.78, (x, y, z) => { b.cyl(0.075, 0.085, 0.4, { x, y: y + 0.14, z, color: '#a82430', top: '#f0605a', finish: 'gloss', seg: 14 }); b.cyl(0.09, 0.09, 0.05, { x, y: y + 0.35, z, color: '#e0a02a', finish: 'metal', seg: 14 }); b.sphere(0.075, { x, y: y + 0.42, z, sy: 1.2, color: '#e0a02a', top: '#fff08a', finish: 'metal', seg: 12 }); })));
    // the pagoda
    const pagoda = new THREE.Group();
    pagoda.add(
      shadedModel((b) => {
        b.cyl(1.45, 1.6, 0.4, { y: 0.1, color: '#8a8aa0', top: '#dcdce8', seg: 8 });
        for (let f = 0; f < 4; f++) {
          const [w, y] = [1.45 - f * 0.26, 0.3 + f * 0.92];
          b.box(w, 0.6, w, { y: y + 0.3, color: '#f0dcc4', top: '#fffaf0', r: 0.01 });
          for (const p of [-1, 1]) for (const q of [-1, 0, 1]) { b.box(0.08, 0.6, 0.08, { x: (q * w) / 2, y: y + 0.3, z: (p * w) / 2, color: '#c8303a', r: 0.01 }); b.box(0.08, 0.6, 0.08, { x: (p * w) / 2, y: y + 0.3, z: (q * w) / 2, color: '#c8303a', r: 0.01 }); }
          // a roof with corners that turn up
          for (let i = 0; i < 4; i++) b.cyl(w * (0.98 - i * 0.16), w * (1.12 - i * 0.16), 0.07, { y: y + 0.66 + i * 0.075, ry: PI / 4, color: i ? '#2f4a6a' : '#1f3550', top: '#6a90b8', seg: 4, finish: 'satin' });
          for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4; b.tube([V(Math.cos(a) * w * 0.9, y + 0.68, Math.sin(a) * w * 0.9), V(Math.cos(a) * w * 1.1, y + 0.7, Math.sin(a) * w * 1.1), V(Math.cos(a) * w * 1.24, y + 0.84, Math.sin(a) * w * 1.24)], 0.05, { color: '#e0a02a', finish: 'metal', seg: 8 }); }
        }
        b.cyl(0.03, 0.05, 1.0, { y: 4.5, color: '#e0a02a', finish: 'metal', seg: 10 });
        for (let i = 0; i < 5; i++) b.torus(0.15 - i * 0.02, 0.022, { y: 4.25 + i * 0.13, rx: PI / 2, color: '#ffd76a', finish: 'metal', seg: 18 });
        b.sphere(0.07, { y: 5.02, color: '#ffe88a', finish: 'metal', seg: 12 });
      }),
      unlit(model((b) => { for (let f = 0; f < 4; f++) { const w = 1.45 - f * 0.26; for (const q of [-1, 1]) b.box(w * 0.3, 0.34, 0.02, { x: q * w * 0.25, y: 0.58 + f * 0.92, z: w / 2 + 0.012, color: '#ffd88a', top: '#fff6d0', r: 0.01 }); } })),
    );
    s.add(new THREE.Group().add(shadedModel((b) => b.sphere(2.1, { sy: 0.22, color: '#6ab85a', top: '#b8f090', finish: 'fabric', seg: 34 })), pagoda), 1.35, -0.95, -8.2, 0.35, 0.92);
    s.take(1.35, -8.2, 1.9);
    for (const [x, z, k, n] of [[-2.55, -5.6, 1.25, 1], [3.0, -5.4, 1.05, 2], [-3.15, 0.4, 1.1, 3], [3.75, 3.2, 1.1, 4], [-3.3, -2.3, 0.8, 5], [-3.5, 4.6, 0.95, 6]]) { s.add(shadedModel((b) => b.sphere(0.95 * k, { sy: 0.3, color: '#6ab85a', top: '#b8f090', finish: 'fabric', seg: 26 })), x, -1.0, z); cherry(s, x, -0.75, z, k, n); }
    // the gate in the water
    s.add(shadedModel((b) => { const o = { color: '#c8303a', top: '#ff6a5a', finish: 'gloss' as const }; for (const k of [-1, 1]) { b.cyl(0.1, 0.13, 2.0, { x: k * 0.75, y: 0.9, rz: k * 0.04, ...o, seg: 16 }); b.cyl(0.17, 0.17, 0.2, { x: k * 0.79, y: 0.05, color: '#2a1a2a', seg: 16 }); } b.box(1.85, 0.11, 0.13, { y: 1.5, ...o, r: 0.02 }); b.tube([V(-1.25, 2.06, 0), V(-0.6, 1.92, 0), V(0.6, 1.92, 0), V(1.25, 2.06, 0)], 0.12, { ...o, seg: 20 }); b.tube([V(-1.32, 2.2, 0), V(-0.6, 2.05, 0), V(0.6, 2.05, 0), V(1.32, 2.2, 0)], 0.085, { color: '#2a1a2a', top: '#6a5a70', seg: 20 }); b.box(0.24, 0.3, 0.09, { y: 1.72, color: '#e0a02a', r: 0.02, finish: 'metal' }); }), 2.15, -0.95, -0.9, -0.5, 0.78);
    s.take(2.15, -0.9, 0.85);
    // koi
    const koi = Array.from({ length: 8 }, (_, i) => {
      const [a, q] = [['#ffffff', '#ff6a3a'], ['#ff9a2e', '#ffffff'], ['#ffffff', '#2a2a3a'], ['#ff5a4a', '#ffd0a0']][i % 4];
      const tail = new THREE.Group().add(shadedModel((b) => b.sphere(0.13, { x: -0.13, sx: 1.25, sy: 0.15, sz: 0.85, color: q, top: pale(q, 0.4), seg: 10 }), false));
      tail.position.x = -0.3;
      const g = new THREE.Group().add(tail, shadedModel((b) => { b.sphere(0.16, { sx: 2.2, sy: 0.55, color: dark(a, 0.06), top: a, finish: 'gloss', seg: 16 }); for (const [x, z, r] of [[0.12, 0.03, 0.09], [-0.1, -0.03, 0.1]]) b.sphere(r, { x, y: 0.045, z, sx: 1.3, sy: 0.45, color: q, finish: 'gloss', seg: 10 }); for (const k of [-1, 1]) b.sphere(0.08, { x: 0.1, z: k * 0.17, sx: 0.7, sy: 0.15, color: pale(q, 0.4), seg: 8 }); }, false));
      s.group.add(g);
      return { g, tail };
    });
    s.tick((t) => koi.forEach(({ g, tail }, i) => { const dir = i % 2 ? 1 : -1; const a = t * (0.2 + (i % 3) * 0.05) * dir + i; const [cx, cz, r] = [[-1.95, 1.0, 0.55], [1.55, 0.9, 0.5], [-2.3, -1.2, 0.6], [2.9, 3.6, 0.6]][i % 4]; g.position.set(cx + Math.cos(a) * r, -0.94, cz + Math.sin(a) * r * 1.3); g.rotation.y = -Math.atan2(Math.cos(a) * 1.3 * dir, -Math.sin(a) * dir); tail.rotation.y = Math.sin(t * 6 + i) * 0.5; }));
    s.add(shadedModel((b) => { stoneLamp(b, 0, 0, 0, 1.3); b.sphere(0.5, { y: -0.05, sy: 0.3, color: '#8a8aa0', top: '#c8c8d8', seg: 12 }); }), -2.55, -0.95, 1.95);
    s.take(-2.55, 1.95, 0.5);
    s.scatter(14, 0.28, (i) => shadedModel((b) => { if (i % 2) { for (let k = 0; k < 3; k++) b.sphere(0.2 + k * 0.05, { x: Math.cos(k * 2.1) * 0.2, y: 0.05, z: Math.sin(k * 2.1) * 0.2, sy: 0.65, color: '#7a7a92', top: '#d0d0de', seg: 9 }); } else { for (let k = 0; k < 8; k++) b.sphere(0.13, { x: Math.cos(k * 0.785) * 0.13, y: 0.13, z: Math.sin(k * 0.785) * 0.13, sx: 0.55, sy: 1.1, sz: 0.55, rz: -Math.cos(k * 0.785) * 0.6, rx: Math.sin(k * 0.785) * 0.6, color: '#ff6aa0', top: '#ffe0ec', finish: 'satin', seg: 8 }); b.sphere(0.07, { y: 0.16, color: '#ffd24a', seg: 8 }); b.cyl(0.34, 0.34, 0.02, { y: 0.01, color: '#4a9a4a', top: '#8ad070', seg: 20 }); } }), { gap: 0.35, far: 1.9, y: -0.95 });
    s.group.add(drift(c, s.time, { n: 130, colors: ['#ffb0cc', '#ffd0e0', '#ffffff', '#ff94b8'], size: 0.15, speed: -0.4, sway: 1.3, high: 5, low: -0.8, soft: false }));
  },
  seat: () => shadedModel((b) => {
    // a cushion on a wooden step
    b.box(1.75, 0.12, 1.45, { y: -0.34, color: '#8a5030', top: '#d8985a', r: 0.03 });
    for (const x of [-0.7, 0.7]) b.box(0.12, 0.3, 1.2, { x, y: -0.52, color: '#6a3a24', r: 0.02 });
    b.box(1.35, 0.26, 1.15, { y: -0.14, color: '#d8406a', top: '#ff8fb0', r: 0.12, finish: 'fabric' });
    for (const x of [-0.64, 0.64]) for (const z of [-0.54, 0.54]) b.sphere(0.08, { x, y: -0.12, z, color: '#ffd24a', finish: 'fabric', seg: 10 });
  }),
  spool: (r) => shadedModel((b) => stoneLamp(b, 0, 0, 0, (r / 0.28) * 0.94)),
};

/* ================= 23. the pixels ================= */

const PIX = ['#ff5a5a', '#ffb52e', '#4fc85a', '#3fa8ff', '#b46bff'];
/** a picture of small cubes that stands up: every letter is a colour */
function voxels(rows: string[], colors: Record<string, string>, size: number, deep = 1) {
  return shadedModel((b) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (colors[ch]) b.box(size * 0.97, size * 0.97, size * deep, { x: (i - row.length / 2 + 0.5) * size, y: (rows.length - j - 0.5) * size, color: dark(colors[ch], 0.12), top: pale(colors[ch], 0.18), r: size * 0.08 }); })));
}
const pixels: Theme = {
  music: 'dj3',
  sky: { top: '#3a8aff', horizon: '#b8ecff', glsl: 'vec2 q=floor(s*vec2(14.,26.)+vec2(t*.5,0.))/vec2(14.,26.); float cl=step(.56,fbm(q*vec2(1.6,3.4))); k=mix(k,vec3(1.),cl*.9*step(.04,h));' },
  light: { key: '#fff8e4', power: 2.4, from: [-5, 10, 4], up: '#e4f4ff', down: '#7aa86a', soft: 1.3, fill: '#a8d8ff', rim: '#fff0c0', env: 0.45 },
  ground: {
    y: -0.85,
    colors: ['#3f9fff', '#2f7fe8', '#a8e4ff', '#ffffff'],
    from: 12,
    // a sea of squares
    glsl: `vec2 q=floor(p*4.)/4.; float dd=land(q+.125); float w=sin(q.x*1.7+floor(t*3.)*.5)+sin(q.y*2.3-floor(t*3.)*.4)+noise(q*2.+floor(t*3.)*.3)*1.5; vec3 k=mix(b,a,step(.4,w)); k=mix(k,c,step(1.75,w)*.75); float f=dd+.12*sin(floor(t*2.)+q.x*3.); k=mix(k,c,step(f,.75)); k=mix(k,e,step(f,.4)); vec2 g=fract(p*4.); k*=.95+.05*step(.06,min(g.x,g.y)); k*=1.-.22*step(land(q-vec2(.4,.4)+.125),.3)*step(.4,f); return k;`,
  },
  land: {
    edge: 0.06,
    paint(g, c) {
      const rnd = mulberry32(23);
      const S = 0.2;
      for (let x = Math.floor(c.box.x0 / S) * S - S; x < c.box.x1 + S; x += S) for (let z = Math.floor(c.box.z0 / S) * S - S; z < c.box.z1 + S; z += S) { const r = rnd(); const big = (Math.floor(x / 0.8) + Math.floor(z / 0.8)) & 1; g.fillStyle = mix(big ? '#7ed85a' : '#8ae466', r < 0.5 ? '#6cc84c' : '#a4f280', r < 0.12 || r > 0.86 ? 0.85 : 0.15); g.fillRect(x, z, S + 0.004, S + 0.004); }
      const px = (x: number, z: number, rows: string[], cols: Record<string, string>, s = 0.1) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (cols[ch]) { g.fillStyle = cols[ch]; g.fillRect(x + i * s, z + j * s, s + 0.003, s + 0.003); } }));
      // flowers and a path of pixels
      for (let i = 0; i < 24; i++) { const [x, z] = [lerp(-2.2, 2.2, rnd()), lerp(c.box.z0, c.box.z1, rnd())]; if (c.field(x, z) > -0.4) continue; px(Math.round(x / S) * S, Math.round(z / S) * S, [' a ', 'aba', ' a '], { a: PIX[i % 5], b: '#ffffff' }, 0.066); }
      for (let i = 0; i < 20; i++) { const z = 4.2 - i * 0.2; px(-0.5 + Math.round(Math.sin(i * 0.5) * 1.5) * 0.1, z, ['aa'], { a: i % 2 ? '#f4d890' : '#ffe8a8' }, 0.2); }
      px(0.95, -3.95, [' a   a ', 'aaa aaa', 'aaaaaaa', 'aaaaaaa', ' aaaaa ', '  aaa  ', '   a   '], { a: '#ff5a7a' }, 0.13);
    },
    side: { out: (t) => 0.14 + Math.floor(t * 4) * 0.035, colors: ['#6cc84c', '#b87a46', '#a86a3a', '#8a5430'], rows: 9 },
  },
  rim: {
    r: 0.155,
    lift: 0.09,
    long: 0.62,
    flat: 0.9,
    paint(g) { const rnd = mulberry32(8); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = mix('#f0a84e', '#ffd07a', rnd()); g.fillRect(i * 16, j * 16, 16, 16); } g.fillStyle = '#b8702e'; for (const y of [0, 64]) g.fillRect(0, y, 128, 7); g.fillRect(0, 0, 7, 64); g.fillRect(64, 64, 7, 64); },
  },
  ball: '#ff4a6a',
  flag: '#ff5a5a',
  tee: ['#3fa8ff', '#ffffff'],
  wall: 0.5,
  dust: '#ffe8b0',
  cheer: 'Smashed!',
  hero: [-0.9, 2.5, -7.0],
  build(s) {
    const { c, rnd } = s;
    // floating islands, clouds and trees, all of cubes
    const tree = (b: B, x: number, y: number, z: number, k: number, col: string) => { b.box(0.22 * k, 0.6 * k, 0.22 * k, { x, y: y + 0.3 * k, z, color: '#8a5430', top: '#c08a54', r: 0.01 }); const r = mulberry32(Math.round(x * 50 + z * 9 + 400)); for (let j = 0; j < 3; j++) for (let i = -2; i < 3; i++) for (let q = -2; q < 3; q++) { const edge = Math.max(Math.abs(i), Math.abs(q)) === 2; if ((j === 2 && edge) || (edge && r() < 0.3)) continue; if (j < 2 && !edge && j > 0) continue; b.box(0.25 * k, 0.25 * k, 0.25 * k, { x: x + i * 0.25 * k, y: y + (0.7 + j * 0.25) * k, z: z + q * 0.25 * k, color: dark(col, 0.1 + r() * 0.1), top: pale(col, r() * 0.35), r: 0.015 }); } };
    const isle = (x: number, y: number, z: number, n: number, m: number, k: number, more?: (b: B) => void) => {
      const o = s.add(shadedModel((b) => { const r = mulberry32(n * 7 + m); for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) for (let q = 0; q < m; q++) { const [u, v] = [Math.abs(i - (n - 1) / 2) / (n / 2), Math.abs(q - (m - 1) / 2) / (m / 2)]; if (Math.max(u, v) > 1.15 - j * 0.28 + r() * 0.12) continue; b.box(0.3, 0.3, 0.3, { x: (i - (n - 1) / 2) * 0.3, y: -0.15 - j * 0.3, z: (q - (m - 1) / 2) * 0.3, color: j ? mix('#8a5430', '#a86a3a', r()) : '#5fb84a', top: j ? '#c08a54' : mix('#8ae466', '#a4f280', r()), r: 0.015 }); } more?.(b); }), x, y, z, 0, k);
      s.take(x, z, n * 0.16 * k);
      bob(s, o, 0.07, 0.8, x * 3);
      return o;
    };
    isle(2.9, -0.1, 3.9, 5, 5, 0.85, (b) => tree(b, 0, 0, 0, 0.9, '#4fc85a'));
    isle(-3.05, 0.0, 0.6, 5, 6, 0.85, (b) => tree(b, 0.1, 0, -0.1, 1.0, '#ff8fb8'));
    isle(2.45, -0.15, 0.1, 5, 4, 0.8, (b) => { for (const [x, k] of [[-0.35, 1], [0.3, 2]]) b.box(0.3, 0.3 * k, 0.3, { x, y: 0.15 * k, color: '#e08a2e', top: '#ffce5a', r: 0.02 }); });
    isle(-3.2, 0.15, -4.9, 4, 4, 0.9, (b) => tree(b, 0, 0, 0, 0.9, '#ffb52e'));
    // the castle of pixels, and a cat of pixels that lives there
    const house = new THREE.Group().add(
      voxels(['a a a   a a a', 'aaaaa   aaaaa', 'aabaa a aabaa', 'aaaaaaaaaaaaa', 'aaaacaacaaaaa', 'aabaaaaaaabaa', 'aaaaaddaaaaaa', 'aaaaddddaaaaa', 'aaaaddddaaaaa'], { a: '#e8dcf8', b: '#3fa8ff', c: '#ffd24a', d: '#7a4a8a' }, 0.26, 2.6),
    );
    house.add(shadedModel((b) => { for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) b.box(1.3 - i * 0.32, 0.27, 1.05 - i * 0.24, { x: k * 1.04, y: 2.47 + i * 0.26, color: dark(k < 0 ? '#ff5a5a' : '#3fa8ff', 0.1), top: pale(k < 0 ? '#ff5a5a' : '#3fa8ff', 0.25), r: 0.02 }); } }));
    s.add(house, -1.1, -0.85, -7.0, 0.05, 0.95);
    s.take(-1.1, -7.0, 1.9);
    // coins that turn, hearts and stars
    const loot = [['coin', -3.0, 3.0], ['heart', 1.75, -5.7], ['star', 2.1, 1.35], ['coin', -3.05, -1.25], ['gem', 3.1, -2.2], ['coin', 2.8, 2.1]] as const;
    loot.forEach(([kind, x, z], i) => {
      const o = s.add(
        kind === 'coin' ? voxels([' aaaa ', 'abbbba', 'abccba', 'abccba', 'abbbba', ' aaaa '], { a: '#e08a1e', b: '#ffc62e', c: '#fff0a0' }, 0.1, 1.6)
          : kind === 'heart' ? voxels([' aa aa ', 'abaaaaa', 'aaaaaaa', ' aaaaa ', '  aaa  ', '   a   '], { a: '#ff4a6a', b: '#ffffff' }, 0.13, 1.6)
            : kind === 'star' ? voxels(['   a   ', '  aaa  ', 'aaaaaaa', ' abaBa '.replace('B', 'b'), ' aaaaa ', ' aa aa '], { a: '#ffd23d', b: '#7a4a1e' }, 0.12, 1.6)
              : voxels([' aaaa ', 'abbbba', 'abbbba', ' abba ', '  aa  '], { a: '#3fa8ff', b: '#a8f0ff' }, 0.12, 1.6),
        x, 0.15, z,
      );
      s.take(x, z, 0.4);
      s.tick((t) => { o.rotation.y = t * 1.6 + i; o.position.y = 0.1 + Math.sin(t * 2 + i) * 0.1; });
    });
    const clouds = [[-2.9, 5.0, 0.8], [3.0, -5.9, 0.9], [3.35, -0.95, 0.6], [-3.3, -2.9, 0.65]].map(([x, z, k], i) => { s.take(x, z, 0.7 * k); const o = s.add(voxels(['   aaa    ', ' aaaaaaa  ', 'aaaaaaaaaa', 'bbbbbbbbbb'], { a: '#ffffff', b: '#cfe8ff' }, 0.2, 3), x, -0.3, z, 0, k); s.tick((t) => (o.position.x = x + Math.sin(t * 0.25 + i) * 0.25)); return o; });
    void [clouds, rnd];
    s.group.add(drift(c, s.time, { n: 50, colors: ['#ffffff', '#fff08a', '#a8f0ff'], size: 0.09, speed: 0.2, high: 4, low: -0.5, soft: false }));
  },
  seat: () => {
    const g = new THREE.Group();
    g.add(shadedModel((b) => { b.box(1.5, 1.0, 1.3, { y: -0.52, color: '#d8861e', top: '#ffc84a', r: 0.05 }); for (const x of [-0.64, 0.64]) for (const y of [-0.13, -0.9]) b.box(0.12, 0.12, 0.05, { x, y, z: 0.64, color: '#8a4a12', r: 0.01 }); }));
    const m = sign(0.8, 0.8, (q, W) => { const S = W / 10; q.fillStyle = '#fff6d8'; for (const [x, y, w, h] of [[3, 5, 4, 3], [2, 6, 6, 2], [1, 3, 2, 2], [3, 1, 1.6, 2], [5.4, 1, 1.6, 2], [7, 3, 2, 2]]) q.fillRect(x * S, y * S, w * S, h * S); });
    m.position.set(0, -0.52, 0.66);
    g.add(m);
    return g;
  },
  // bricks that fly away
  pin: (r, i) => shadedModel((b) => { const s = r * 1.96; const col = PIX[Math.floor(i / 5) % 3 === 0 ? 0 : Math.floor(i / 5) % 3 === 1 ? 1 : 3]; b.box(s, s, s, { y: s / 2, color: dark(col, 0.14), top: pale(col, 0.16), r: 0.035, finish: 'satin' }); for (const [x, y, w] of [[-0.12, 0.34, 0.16], [0.1, 0.16, 0.2], [-0.13, 0.1, 0.1]]) b.box(w, 0.06, 0.02, { x, y, z: s / 2 + 0.002, color: pale(col, 0.4), r: 0.005 }); b.box(s * 0.5, 0.012, s * 0.5, { y: s + 0.001, color: pale(col, 0.45), r: 0.005 }); }),
  portal: () => {
    const o = { color: '#1f9a86', top: '#7af0cc', finish: 'gloss' as const };
    const mouth = (b: B) => { b.cyl(0.47, 0.47, 0.26, { y: 0.1, open: true, ...o, seg: 32 }); b.torus(0.415, 0.06, { y: 0.23, rx: PI / 2, ...o, seg: 32 }); };
    return {
      in: shadedModel((b) => { b.torus(0.43, 0.075, { y: 0.02, rx: PI / 2, ...o, seg: 36 }); b.cyl(0.37, 0.37, 0.5, { y: -0.26, open: true, color: '#0f4a4a', top: '#1f9a86', seg: 30 }); b.cyl(0.36, 0.36, 0.02, { y: -0.5, color: '#062a30', seg: 30 }); }),
      out: (() => { const g = new THREE.Group(); const p = shadedModel((b) => { mouth(b); b.cyl(0.39, 0.39, 0.5, { y: -0.25, ...o, seg: 32 }); b.cyl(0.36, 0.36, 0.02, { y: 0.17, color: '#062a30', seg: 30 }); }); p.rotation.z = -PI / 2; p.position.set(0.02, 0.42, 0); g.add(p); return g; })(),
    };
  },
};

/* ================= 24. the jungle ================= */

function leafy(b: B, x: number, y: number, z: number, s: number, n: number, col = '#3aa04a') {
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + s; for (let k = 0; k < 4; k++) { const u = (k + 1) / 4; b.sphere(0.19 * s * (1.25 - Math.abs(u - 0.5)), { x: x + Math.cos(a) * u * 0.75 * s, y: y + Math.sin(u * 2.6) * 0.45 * s, z: z + Math.sin(a) * u * 0.75 * s, sy: 0.22, color: dark(col, 0.34), top: mix(col, '#d8ff7a', 0.28), finish: 'satin', seg: 6 }); } }
}
const jungle: Theme = {
  music: 'dw4',
  sky: { top: '#1f7a6a', horizon: '#d8f0a0', glsl: 'float r=pow(.5+.5*sin(s.x*6.-h*3.+sin(s.x*2.)*2.),6.); k+=vec3(1.,1.,.6)*r*.25*smoothstep(0.,.4,h);' },
  light: { key: '#fff2c4', power: 2.0, from: [5, 10, 3.5], up: '#d8f4d0', down: '#3a7a4a', soft: 1.0, fill: '#8fe0c0', rim: '#fff0a0', env: 0.42 },
  ground: {
    y: -0.8,
    colors: ['#3f9a4a', '#1f5f3a', '#3fc8c0', '#c8f08a'],
    from: 10,
    glsl: `float n=fbm(p*.9); vec3 k=mix(b,a,smoothstep(.25,.75,n)); vec2 v=cells(p*2.2,1.); k*=.72+.55*smoothstep(0.,.5,v.y-v.x); k+=e*.14*smoothstep(.62,.8,noise(p*3.)); k*=.9+.2*noise(p*12.);
float riv=p.x*.5+p.y*.3+2.45+sin(p.y*.8)*.35; float w=smoothstep(.62,.5,abs(riv)); vec3 wa=mix(c,vec3(.12,.5,.55),smoothstep(.0,.5,.55-abs(riv))); vec2 q=cells(p*1.5+vec2(t*.2,t*.5),t); wa+=smoothstep(.16,0.,q.y-q.x)*.35; k=mix(k,vec3(.5,.4,.26),smoothstep(.78,.62,abs(riv))*.7); k=mix(k,wa,w); k*=1.-.4*smoothstep(1.1,.1,land(p+vec2(.45,-.45))); return k;`,
  },
  land: {
    edge: 0.2,
    paint(g, c) {
      const rnd = mulberry32(24);
      fillAll(g, c, '#7a9a5a');
      // tiles of an old temple, with moss
      const S = 0.66;
      for (let x = -4; x < 4; x += S) for (let z = c.box.z0 - 1; z < c.box.z1 + 1; z += S) {
        g.fillStyle = mix('#c8b88a', '#e8dcb0', rnd());
        g.beginPath();
        g.roundRect(x + 0.025, z + 0.025, S - 0.05, S - 0.05, 0.07);
        g.fill();
        if (rnd() < 0.3) { g.save(); g.translate(x + S / 2, z + S / 2); g.strokeStyle = 'rgba(150,124,78,.75)'; g.lineWidth = 0.035; g.beginPath(); const kind = Math.floor(rnd() * 3); if (kind === 0) for (let a = 0; a < 11; a += 0.2) g.lineTo(Math.cos(a) * a * 0.02, Math.sin(a) * a * 0.02); else if (kind === 1) { g.rect(-0.19, -0.19, 0.38, 0.38); g.rect(-0.09, -0.09, 0.18, 0.18); } else { g.arc(-0.1, -0.05, 0.05, 0, TAU); g.moveTo(0.15, -0.05); g.arc(0.1, -0.05, 0.05, 0, TAU); g.moveTo(-0.14, 0.12); g.lineTo(0.14, 0.12); } g.stroke(); g.restore(); }
      }
      for (let i = 0; i < 300; i++) { const [x, z] = [lerp(c.box.x0, c.box.x1, rnd()), lerp(c.box.z0, c.box.z1, rnd())]; const near = c.field(x, z) > -0.45; if (!near && rnd() < 0.72) continue; g.fillStyle = ['rgba(104,176,84,.75)', 'rgba(132,204,100,.7)', 'rgba(84,152,72,.7)'][i % 3]; g.beginPath(); g.ellipse(x, z, 0.06 + rnd() * 0.14, 0.05 + rnd() * 0.1, rnd() * 3, 0, TAU); g.fill(); }
      // the groove the boulder has made
      g.strokeStyle = 'rgba(122,96,62,.55)';
      g.lineWidth = 0.9;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-1.95, 0.25);
      g.lineTo(1.95, 0.25);
      g.stroke();
      g.strokeStyle = 'rgba(96,72,48,.4)';
      g.lineWidth = 0.035;
      for (let i = 0; i < 9; i++) { g.beginPath(); const z = -0.12 + i * 0.09; g.moveTo(-2 + rnd() * 0.5, z); g.lineTo(2 - rnd() * 0.5, z + 0.02); g.stroke(); }
    },
    side: { out: (t, p) => 0.16 + Math.floor(t * 3) * 0.07 + Math.sin(p.x * 5 + p.z * 5) * 0.015, colors: ['#a89a6a', '#8a7c54', '#5f6a44'], rows: 8 },
  },
  rim: {
    r: 0.155,
    lift: 0.08,
    long: 0.6,
    wob: (i) => 0.92 + Math.sin(i * 1.3) * 0.1,
    flat: 0.85,
    paint(g) { const rnd = mulberry32(3); g.fillStyle = '#8a7c58'; g.fillRect(0, 0, 128, 128); for (const y of [0, 64]) { g.fillStyle = mix('#c0b088', '#d8caa0', rnd()); g.beginPath(); g.roundRect(3, y + 4, 122, 56, 8); g.fill(); } for (let i = 0; i < 46; i++) { g.fillStyle = i % 2 ? '#68b054' : '#84cc64'; g.beginPath(); g.ellipse(rnd() * 128, rnd() * 128, 9, 5, rnd() * 3, 0, TAU); g.fill(); } },
  },
  ball: '#ff8a1e',
  flag: '#e8453a',
  basket: ['#8a5a2e', '#e8c080', '#e8453a'],
  tee: ['#e8453a', '#ffe08a'],
  wall: 0.45,
  dust: '#e8dcb0',
  hero: [-0.6, 2.8, -7.2],
  build(s) {
    const { c } = s;
    // ferns and flowers on the wall
    s.group.add(shadedModel((b) => along(c, 0.72, (x, y, z, _a, i) => { if (i % 3) leafy(b, x, y + 0.1, z, 0.3 + (i % 2) * 0.08, 6); else { const col = ['#ff4a7a', '#ffb52e', '#b46bff'][Math.floor(i / 3) % 3]; for (let k = 0; k < 6; k++) b.sphere(0.075, { x: x + Math.cos(k * 1.05) * 0.075, y: y + 0.2, z: z + Math.sin(k * 1.05) * 0.075, sy: 0.5, color: col, top: pale(col, 0.5), finish: 'satin', seg: 6 }); b.sphere(0.045, { x, y: y + 0.24, z, color: '#ffe46a', seg: 8 }); } }, 0.17)));
    // the temple: steps, and a door in the shape of a cat
    const temple = new THREE.Group();
    temple.add(
      shadedModel((b) => {
        const st = (w: number, h: number, d: number, y: number, z = 0) => b.box(w, h, d, { y, z, color: '#8f8460', top: '#dccfa0', r: 0.05, finish: 'satin' });
        st(4.2, 0.6, 2.3, 0.3);
        st(3.5, 0.6, 1.9, 0.9);
        st(2.8, 0.6, 1.5, 1.5);
        st(2.0, 1.0, 1.1, 2.3);
        st(2.3, 0.2, 1.35, 2.88);
        for (let i = 0; i < 9; i++) b.box(1.0, 0.2, 0.22, { y: 0.1 + i * 0.2, z: 1.72 - i * 0.14, color: '#a89a70', top: '#f0e4b8', r: 0.02 });
        for (const k of [-1, 1]) { b.box(0.22, 0.36, 1.5, { x: k * 0.66, y: 0.95, z: 1.15, rx: 0.95, color: '#8f8460', top: '#dccfa0', r: 0.03 }); b.cone(0.3, 0.6, { x: k * 0.62, y: 3.2, sz: 0.7, color: '#8f8460', top: '#dccfa0', seg: 4 }); }
        b.sphere(0.48, { y: 2.25, z: 0.5, sz: 0.25, color: '#1a2420', seg: 24 });
        for (const k of [-1, 1]) b.cone(0.17, 0.34, { x: k * 0.3, y: 2.66, z: 0.53, sz: 0.3, rz: -k * 0.3, color: '#1a2420', seg: 10 });
        // vines
        for (let i = 0; i < 11; i++) { const x = -1.9 + i * 0.38; const lev = Math.abs(x) > 1.5 ? 0.6 : Math.abs(x) > 1.1 ? 1.75 : 2.9; const z = Math.abs(x) > 1.5 ? 1.17 : Math.abs(x) > 1.1 ? 0.78 : 0.7; if (Math.abs(x) < 0.55) continue; for (let k = 0; k < 4 + (i % 3); k++) b.sphere(0.085, { x: x + Math.sin(k * 2 + i) * 0.05, y: lev - k * 0.14, z, sy: 0.8, sz: 0.5, color: '#2f8a3a', top: '#9ae070', seg: 7 }); }
      }),
      unlit(model((b) => { for (const k of [-1, 1]) b.sphere(0.1, { x: k * 0.19, y: 2.32, z: 0.62, sy: 1.2, sz: 0.4, color: '#ffcf3a', top: '#fff8b0', seg: 12 }); })),
      glow('#ffcf3a', 1.8, V(0, 2.3, 0.8), 0.5),
    );
    s.add(temple, -0.6, -0.8, -7.3, 0.04, 1.0);
    s.take(-0.6, -7.3, 2.3);
    // fires on poles
    for (const [x, z] of [[-1.95, -5.75], [0.75, -5.85], [-0.55, 3.0], [2.35, -1.6]]) {
      s.take(x, z, 0.35);
      const fire = unlit(model((b) => { b.sphere(0.14, { sy: 1.3, color: '#ff7a1e', top: '#ffce3a', seg: 14 }); b.cone(0.11, 0.3, { y: 0.2, color: '#ffae2e', top: '#fff0a0', seg: 12 }); b.sphere(0.07, { y: 0.0, z: 0.08, color: '#fff6c0', seg: 10 }); }));
      const g = new THREE.Group().add(shadedModel((b) => { b.cyl(0.06, 0.08, 1.2, { y: 0.55, color: '#8a5a2e', top: '#d09a5a', seg: 10 }); for (const y of [0.35, 0.85]) b.torus(0.075, 0.025, { y, rx: PI / 2, color: '#e8d0a0', seg: 12 }); b.cyl(0.2, 0.1, 0.24, { y: 1.22, color: '#5a3a24', top: '#a87a4a', seg: 14 }); }), fire, glow('#ff9a2e', 1.8, V(0, 1.45, 0.1), 0.6));
      fire.position.y = 1.4;
      s.add(g, x, -0.8, z);
      s.tick((t) => { fire.scale.set(1 + Math.sin(t * 11 + x) * 0.1, 1 + Math.sin(t * 13 + z) * 0.18, 1); fire.rotation.z = Math.sin(t * 7 + x) * 0.12; });
    }
    for (const [x, z, h, a] of [[3.15, -4.9, 2.3, 2.8], [-3.2, -4.3, 2.0, 0.3], [-3.25, 3.2, 1.9, 0.6], [3.3, 3.6, 2.1, 2.7]]) { s.take(x, z, 0.5); const p = palm(mulberry32(Math.round(h * 60 + z)), h); s.add(p.g, x, -0.8, z, a, 0.9); s.tick((t) => p.crown.rotation.set(Math.sin(t * 1.0 + x) * 0.05, 0, Math.cos(t * 0.9 + z) * 0.05)); }
    // heads of stone
    for (const [x, z, k, a] of [[-1.35, 4.35, 1.05, 0.3], [2.65, 5.0, 0.95, -0.4], [1.95, -1.6, 0.01, 0]]) {
      if (k < 0.1) continue;
      s.take(x, z, 0.7);
      s.add(shadedModel((b) => { const o = { color: '#7f7a62', top: '#d0c8a0', finish: 'satin' as const }; b.box(0.95, 1.05, 0.8, { y: 0.5, ...o, r: 0.2 }); for (const q of [-1, 1]) { b.cone(0.24, 0.4, { x: q * 0.3, y: 1.15, sz: 0.7, ...o, seg: 10 }); b.sphere(0.15, { x: q * 0.22, y: 0.62, z: 0.38, sz: 0.4, color: '#2a3020', seg: 12 }); b.sphere(0.075, { x: q * 0.22, y: 0.62, z: 0.44, sz: 0.4, color: '#5fe0b0', top: '#d0fff0', finish: 'gloss', seg: 10 }); b.box(0.3, 0.09, 0.12, { x: q * 0.22, y: 0.82, z: 0.4, rz: q * 0.2, ...o, r: 0.03 }); } b.sphere(0.1, { y: 0.45, z: 0.43, sy: 0.7, color: '#a8a080', seg: 10 }); b.box(0.4, 0.07, 0.06, { y: 0.24, z: 0.4, color: '#2a3020', r: 0.02 }); for (let i = 0; i < 9; i++) b.sphere(0.11, { x: Math.cos(i * 2.4) * 0.36, y: 1.0, z: Math.sin(i * 2.4) * 0.3, sy: 0.35, color: '#5aa84a', top: '#a8e880', seg: 8 }); }), x, -0.8, z, a, k);
    }
    // parrots
    for (const [i, [x, y, z, col]] of ([[-2.95, 0.35, 1.9, '#f0384a'], [2.6, 0.2, 2.6, '#2f8ff0'], [1.35, 0.15, -2.1, '#ffb52e']] as const).entries()) {
      const g = new THREE.Group();
      const head = new THREE.Group().add(shadedModel((b) => { b.sphere(0.17, { color: col, top: pale(col, 0.3), finish: 'satin', seg: 16 }); b.sphere(0.1, { x: 0.14, y: -0.03, sy: 1.1, sx: 0.9, sz: 0.7, color: '#ffce4a', top: '#fff0a0', finish: 'gloss', seg: 12 }); for (const k of [-1, 1]) { b.sphere(0.065, { x: 0.07, y: 0.04, z: k * 0.12, color: '#ffffff', seg: 10 }); b.sphere(0.035, { x: 0.1, y: 0.045, z: k * 0.16, color: '#1a1026', finish: 'gloss', seg: 8 }); } }));
      head.position.set(0.05, 0.5, 0);
      g.add(shadedModel((b) => { b.sphere(0.2, { y: 0.22, sy: 1.35, color: col, top: pale(col, 0.2), finish: 'satin', seg: 18 }); for (const k of [-1, 1]) b.sphere(0.16, { x: -0.06, y: 0.2, z: k * 0.16, sy: 1.5, sz: 0.4, color: i === 1 ? '#ffb52e' : '#2fb86a', top: i === 1 ? '#ffe08a' : '#8af0a8', finish: 'satin', seg: 12 }); b.box(0.06, 0.55, 0.14, { x: -0.25, y: -0.15, rz: -0.35, color: '#2f6fd0', top: '#8ac0ff', r: 0.02 }); b.cyl(0.035, 0.035, 0.95, { y: -0.08, rx: PI / 2, color: '#8a5a2e', seg: 8 }); b.cyl(0.05, 0.065, 1.2, { y: -0.6, z: 0.4, color: '#8a5a2e', top: '#c08a54', seg: 8 }); }), head);
      s.add(g, x, y, z, x < 0 ? -0.6 : PI + 0.6, 1.1);
      s.take(x, z, 0.5);
      s.tick((t) => { head.rotation.z = Math.sin(t * 2.3 + i) > 0.5 ? 0.3 : 0; head.rotation.y = Math.sin(t * 0.9 + i * 2) * 0.6; });
    }
    s.scatter(30, 0.34, (i) => shadedModel((b) => leafy(b, 0, 0, 0, 0.75 + (i % 3) * 0.22, 7 + (i % 2), ['#3aa04a', '#58b83e', '#2f8a5a'][i % 3])), { gap: 0.3, far: 2.4, y: -0.8 });
    s.group.add(drift(c, s.time, { n: 70, colors: ['#fff6a0', '#d0ff9a'], size: 0.11, speed: 0.18, sway: 0.9, add: true, high: 3.4, low: -0.5 }));
  },
  seat: () => shadedModel((b) => {
    b.cyl(0.95, 1.05, 0.24, { y: -0.44, color: '#8f8460', top: '#dccfa0', seg: 8 });
    b.cyl(0.84, 0.9, 0.3, { y: -0.17, color: '#a89a70', top: '#f0e4b8', seg: 8 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + PI / 8; b.sphere(0.09, { x: Math.cos(a) * 0.84, y: -0.17, z: Math.sin(a) * 0.84, color: i % 2 ? '#3fc8a8' : '#e8a82a', finish: 'gloss', seg: 10 }); }
    leafy(b, 0.75, -0.5, 0.5, 0.5, 6);
  }),
  mover: (m) => {
    const R = m.kind === 'roll' ? (m.r ?? 0.5) : 0.5;
    const g = new THREE.Group().add(shadedModel((b) => {
      b.sphere(R, { color: '#8a8272', top: '#c8c0a8', finish: 'satin', seg: 26 });
      const r = mulberry32(5);
      for (let i = 0; i < 26; i++) { const u = r() * 2 - 1; const a = r() * TAU; const q = Math.sqrt(1 - u * u); b.sphere(R * (0.16 + r() * 0.14), { x: Math.cos(a) * q * R * 0.9, y: u * R * 0.9, z: Math.sin(a) * q * R * 0.9, color: i % 4 ? '#9a9280' : '#6aa850', top: i % 4 ? '#dcd4bc' : '#a8e07a', seg: 8 }); }
      // a face in it, so you see how it rolls
      for (const k of [-1, 1]) b.sphere(R * 0.17, { x: k * R * 0.32, y: R * 0.3, z: R * 0.86, sz: 0.5, color: '#3a3228', seg: 12 });
      b.box(R * 0.62, R * 0.13, R * 0.2, { y: -R * 0.24, z: R * 0.93, color: '#3a3228', r: 0.02 });
    }));
    g.name = 'spin';
    return g;
  },
};

/* ================= 25. the fun fair ================= */

const FAIR = ['#ff4a6a', '#ffc62e', '#3fc8d8', '#8a5bff', '#58c85a', '#ff8a3e'];
const fair: Theme = {
  music: 'dj0',
  sky: { top: '#2a2a8a', horizon: '#ff9ab0', glsl: 'k+=step(.9975,hash(floor(s*38.)))*smoothstep(.25,.6,h); vec2 q=s*vec2(1.3,2.); vec2 f=fract(q)-.5; float fw=fract(t*.35+hash(floor(q))); float a2=atan(f.y,f.x); k+=mix(vec3(1.,.8,.3),vec3(.4,.9,1.),hash(floor(q)+3.))*smoothstep(.05,.0,abs(length(f)-fw*.4))*step(.5,sin(a2*12.))*(1.-fw)*.9;' },
  light: { key: '#ffe8d0', power: 2.1, from: [-5, 10, 4], up: '#ffd8f0', down: '#6a4a9a', soft: 1.25, fill: '#8fc8ff', rim: '#ffb0d0', env: 0.5 },
  ground: {
    y: -1.15,
    colors: ['#7a5ac8', '#5a3fa8', '#ffe08a', '#ff9ac8'],
    from: 10,
    // the square of the fair, full of confetti and little lights
    glsl: `vec2 q=vec2(p.x+p.y,p.x-p.y)*.9; float ch=mod(floor(q.x)+floor(q.y),2.); vec3 k=mix(a,b,ch); k*=.9+.16*noise(p*3.); vec2 f=abs(fract(q)-.5); k*=.9+.1*step(max(f.x,f.y),.47); vec2 l=fract(q+.5)-.5; float pu=.55+.45*sin(t*3.+floor(q.x+.5)*2.+floor(q.y+.5)*3.); k+=c*(smoothstep(.07,.04,length(l))+exp(-length(l)*8.)*.5)*pu;
vec2 cq=p*3.3; vec2 ci=floor(cq); vec2 cf=fract(cq)-.3-hash2(ci)*.4; float an=hash(ci)*6.28; cf=mat2(cos(an),-sin(an),sin(an),cos(an))*cf; float h=hash(ci+4.); vec3 col=h<.25?vec3(1.,.3,.45):h<.5?vec3(1.,.8,.2):h<.75?vec3(.3,.85,.9):vec3(1.); k=mix(k,col,step(abs(cf.x),.09)*step(abs(cf.y),.045)*step(.55,hash(ci+1.))*.85); k*=1.-.38*smoothstep(1.2,.1,land(p-vec2(.5,.5))); return k;`,
  },
  land: {
    edge: 0.12,
    mat: { rough: 0.5 },
    paint(g, c) {
      fillAll(g, c, '#ffeccb');
      // stripes like a tent, from the middle of every place
      for (const [x, z, r] of [[-1.5, 4.0, 3], [1.1, 0.85, 1.9], [0, -3.9, 4]]) { g.save(); g.beginPath(); if (z > 3) g.rect(-4, 2.95, 8, 5); else if (z > 0) g.rect(0.55, -1, 4, 3.2); else g.rect(-4, -6, 8, 3.8); g.clip(); for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#ffb0b8' : '#fff4de'; g.beginPath(); g.moveTo(x, z); g.arc(x, z, r * 1.6, (i / 20) * TAU, ((i + 1) / 20) * TAU); g.fill(); } g.restore(); }
      g.fillStyle = '#6a3fc0';
      g.beginPath();
      g.arc(-0.75, 1.35, 1.95, 0, TAU);
      g.fill();
      g.strokeStyle = '#ffd24a';
      g.lineWidth = 0.1;
      g.beginPath();
      g.arc(-0.75, 1.35, 1.64, 0, TAU);
      g.stroke();
      outline(g, c, -0.24);
      g.strokeStyle = '#ff4a6a';
      g.lineWidth = 0.06;
      g.stroke();
      // the ring around the basket
      const [hx, hz] = c.def.hole;
      for (const [r, col] of [[0.86, '#ff4a6a'], [0.7, '#ffffff'], [0.56, '#3fc8d8']] as const) { g.fillStyle = col; g.beginPath(); g.arc(hx, hz, r, 0, TAU); g.fill(); }
    },
    side: { out: (t) => 0.2 + t * 0.1, colors: ['#ff4a6a', '#c8305a', '#7a2a7a'], rows: 4, mat: { rough: 0.3 } },
  },
  rim: {
    r: 0.145,
    lift: 0.1,
    long: 0.56,
    mat: { rough: 0.25, rim: 0.3 },
    paint(g) { for (let i = -2; i < 5; i++) { g.fillStyle = i % 2 ? '#ff3f62' : '#ffffff'; g.beginPath(); g.moveTo(0, i * 64); g.lineTo(128, i * 64 - 64); g.lineTo(128, i * 64); g.lineTo(0, i * 64 + 64); g.fill(); } },
  },
  ball: '#3fd8e8',
  flag: '#8a5bff',
  basket: ['#ff4a6a', '#ffe08a', '#3fc8d8'],
  tee: ['#8a5bff', '#ffe08a'],
  wall: 0.55,
  dust: '#fff0c8',
  cheer: 'All down!',
  hero: [-0.8, 3.4, -7.6],
  build(s) {
    const { c } = s;
    // light bulbs on the rim, that run around
    const bulbs = [0, 1, 2].map((k) => unlit(model((b) => along(c, 0.3, (x, y, z, _a, i) => { if (i % 3 === k) b.sphere(0.058, { x, y: y + 0.245, z, color: '#ffce4a', top: '#fffbe0', seg: 8 }); }, 0.14))));
    const off = shadedModel((b) => along(c, 0.3, (x, y, z) => b.sphere(0.052, { x, y: y + 0.24, z, color: '#c88a3a', top: '#ffe0a0', seg: 7 }), 0.14), false);
    s.group.add(off, ...bulbs, halo(c, '#ffb04a', 0.3, 0.9, 0.35));
    s.tick((t) => bulbs.forEach((g, k) => (g.visible = Math.floor(t * 4) % 3 !== k)));
    // the big wheel
    const wheel = new THREE.Group();
    const cabins: THREE.Object3D[] = [];
    wheel.add(
      shadedModel((b) => {
        for (const z of [-0.28, 0.28]) { b.torus(2.0, 0.055, { z, color: '#ff4a8a', top: '#ffb0d0', finish: 'gloss', seg: 70 }); b.torus(1.25, 0.035, { z, color: '#ffc62e', top: '#fff0a0', finish: 'gloss', seg: 50 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.cyl(0.026, 0.026, 2.0, { x: Math.cos(a), y: Math.sin(a), z, rz: a - PI / 2, color: '#fff2f8', seg: 6 }); } }
        b.cyl(0.28, 0.28, 0.8, { rx: PI / 2, color: '#ffc62e', top: '#fff0a0', finish: 'metal', seg: 24 });
      }),
      unlit(model((b) => { for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; b.sphere(0.055, { x: Math.cos(a) * 2.0, y: Math.sin(a) * 2.0, z: 0.35, color: FAIR[i % 6], top: '#ffffff', seg: 7 }); } })),
    );
    for (let i = 0; i < 10; i++) { const col = FAIR[i % 6]; const g = shadedModel((b) => { b.sphere(0.3, { y: -0.34, theta: [PI / 2, PI / 2], sy: 0.9, color: dark(col, 0.1), top: pale(col, 0.25), finish: 'gloss', seg: 20 }); b.cyl(0.3, 0.3, 0.05, { y: -0.33, color: '#ffffff', finish: 'gloss', seg: 22 }); b.cone(0.36, 0.22, { y: 0.06, color: col, top: pale(col, 0.45), finish: 'gloss', seg: 18 }); for (const k of [-1, 1]) b.cyl(0.018, 0.018, 0.36, { x: k * 0.25, y: -0.15, color: '#ffffff', seg: 6 }); if (i % 2) { b.sphere(0.13, { y: -0.2, color: '#2a2038', top: '#5a4a70', seg: 12 }); for (const k of [-1, 1]) { b.cone(0.045, 0.1, { x: k * 0.07, y: -0.08, color: '#2a2038', seg: 6 }); b.sphere(0.03, { x: k * 0.05, y: -0.19, z: 0.115, color: '#ffd23d', seg: 8 }); } } }); wheel.add(g); cabins.push(g); }
    const stand = new THREE.Group().add(wheel, shadedModel((b) => { for (const k of [-1, 1]) for (const z of [-0.45, 0.45]) b.cyl(0.07, 0.1, 2.9, { x: k * 0.62, y: -1.32, z, rz: k * 0.44, color: '#8a5bff', top: '#d0b8ff', finish: 'gloss', seg: 12 }); b.box(2.9, 0.2, 1.4, { y: -2.6, color: '#5a3fa8', top: '#a888f0', r: 0.06 }); }));
    s.add(stand, -0.75, 1.55, -8.0, 0.14, 1.0);
    s.take(-0.75, -8.0, 2.1);
    s.tick((t) => { wheel.rotation.z = t * 0.22; cabins.forEach((g, i) => { const a = (i / 10) * TAU; g.position.set(Math.cos(a) * 2.0, Math.sin(a) * 2.0, 0); g.rotation.z = -wheel.rotation.z + Math.sin(t * 1.5 + i) * 0.06; }); });
    // the circus tent
    const tent = (x: number, z: number, k: number, a: string, q: string, turn: number) => {
      s.take(x, z, 1.1 * k);
      const g = new THREE.Group().add(shadedModel((b) => {
        for (let i = 0; i < 18; i++) { const u = (i / 18) * TAU; const col = i % 2 ? '#fff8ee' : a; b.box(0.37, 1.15, 0.05, { x: Math.cos(u) * 1.0, y: 0.57, z: Math.sin(u) * 1.0, ry: PI / 2 - u, color: dark(col, 0.12), top: col, r: 0.01 }); b.tube([V(Math.cos(u) * 1.12, 1.14, Math.sin(u) * 1.12), V(Math.cos(u) * 0.55, 1.5, Math.sin(u) * 0.55), V(Math.cos(u) * 0.06, 2.3, Math.sin(u) * 0.06)], 0.15, { color: dark(col, 0.06), top: pale(col, 0.15), seg: 9 }); b.sphere(0.14, { x: Math.cos(u) * 1.14, y: 1.1, z: Math.sin(u) * 1.14, sy: 1.1, color: i % 2 ? q : '#ffffff', finish: 'satin', seg: 9 }); }
        b.sphere(0.13, { y: 2.42, color: '#ffc62e', top: '#fff0a0', finish: 'metal', seg: 14 });
        b.cyl(0.02, 0.02, 0.5, { y: 2.7, color: '#ffffff', seg: 6 });
        b.cone(0.1, 0.34, { x: 0.18, y: 2.84, rz: -PI / 2, sz: 0.2, color: q, seg: 8 });
      }));
      s.add(g, x, -1.15, z, turn, k);
    };
    tent(2.55, -7.0, 1.2, '#ff4a6a', '#ffc62e', 0.1);
    tent(1.6, 4.3, 0.95, '#3fa8e8', '#ff8ac0', 0.3);
    tent(-3.4, -2.0, 0.8, '#8a5bff', '#ffc62e', 0.2);
    // balloons in bunches, they want to go up
    for (const [i, [x, z]] of [[2.95, 2.6], [-2.95, 3.4], [3.1, -2.1], [-3.3, -5.3]].entries()) {
      s.take(x, z, 0.5);
      const g = shadedModel((b) => { for (let k = 0; k < 7; k++) { const a = k * 2.4; const [px, py, pz] = [Math.cos(a) * 0.3 * (k ? 1 : 0), 1.55 + (k % 3) * 0.24, Math.sin(a) * 0.3 * (k ? 1 : 0)]; const col = FAIR[(k + i) % 6]; b.sphere(0.25, { x: px, y: py, z: pz, sy: 1.18, color: dark(col, 0.06), top: pale(col, 0.45), finish: 'gloss', seg: 18 }); b.tube([V(px, py - 0.3, pz), V(px * 0.4, 0.8, pz * 0.4), V(0, 0.1, 0)], 0.009, { color: '#ffffff', seg: 6 }); } b.box(0.24, 0.2, 0.24, { y: 0.08, color: '#ff4a6a', top: '#ffb0c0', r: 0.04, finish: 'gloss' }); });
      s.add(g, x, -1.1, z);
      s.tick((t) => { g.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.07; g.rotation.x = Math.cos(t * 0.8 + i) * 0.05; });
    }
    // food: an ice cream and candy floss as high as a cat
    s.scatter(12, 0.32, (i) => shadedModel((b) => {
      const col = FAIR[i % 6];
      if (i % 3 === 0) { b.cone(0.2, 0.55, { y: 0.28, rx: PI, color: '#d8954a', top: '#ffd08a', seg: 18 }); b.sphere(0.24, { y: 0.66, color: '#ffb0d0', top: '#fff0f6', finish: 'satin', seg: 18 }); b.sphere(0.19, { y: 0.95, color: '#a8e8e0', top: '#ffffff', finish: 'satin', seg: 16 }); b.sphere(0.07, { y: 1.16, color: '#f0233f', finish: 'gloss', seg: 10 }); }
      else if (i % 3 === 1) { b.cone(0.1, 0.5, { y: 0.24, rx: PI, color: '#ffffff', seg: 14 }); for (let k = 0; k < 11; k++) b.sphere(0.19, { x: Math.cos(k * 2.4) * 0.16, y: 0.55 + (k % 4) * 0.11, z: Math.sin(k * 2.4) * 0.16, color: '#ff9ad0', top: '#ffe0f0', finish: 'fabric', seg: 10 }); }
      else { b.box(0.5, 0.5, 0.5, { y: 0.25, color: dark(col, 0.1), top: pale(col, 0.2), r: 0.04, finish: 'satin' }); for (const ry of [0, PI / 2]) b.box(0.52, 0.52, 0.11, { y: 0.25, ry, color: '#fff2d8', r: 0.01 }); for (const k of [-1, 1]) b.sphere(0.13, { x: k * 0.12, y: 0.56, sy: 0.7, sz: 0.5, rz: k * 0.4, color: '#fff2d8', seg: 10 }); }
    }), { gap: 0.45, far: 1.9, y: -1.15 });
    void [letters, glow, pool, write];
    s.group.add(drift(c, s.time, { n: 90, colors: ['#ff8fb8', '#ffe27a', '#8ff0ff', '#ffffff'], size: 0.11, speed: -0.3, sway: 0.8, high: 5, low: -1, soft: false }));
  },
  // a podium for the star of the circus
  seat: () => shadedModel((b) => {
    b.cyl(0.84, 1.0, 0.56, { y: -0.32, color: '#3f6ae8', top: '#8ab0ff', finish: 'gloss', seg: 36 });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.sphere(0.12, { x: Math.cos(a) * 0.93, y: -0.32, z: Math.sin(a) * 0.93, sy: 1.0, color: i % 2 ? '#ffffff' : '#ffc62e', finish: 'gloss', seg: 5 }); }
    b.torus(0.84, 0.06, { y: -0.04, rx: PI / 2, color: '#ff4a6a', top: '#ffa0b0', finish: 'gloss', seg: 40 });
    b.torus(1.0, 0.06, { y: -0.58, rx: PI / 2, color: '#ffc62e', finish: 'gloss', seg: 40 });
    b.cyl(0.82, 0.82, 0.03, { y: -0.03, color: '#fff2e0', seg: 36 });
  }),
  // the merry-go-round, seen from above
  disc: (r) => {
    const g = new THREE.Group();
    g.add(
      plateau(r, (q, R) => {
        for (let i = 0; i < 12; i++) { q.fillStyle = ['#ff6a8a', '#fff2dc', '#ffce4a', '#fff2dc', '#4fcfdc', '#fff2dc'][i % 6]; q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, R, (i / 12) * TAU, ((i + 1) / 12) * TAU); q.fill(); }
        q.strokeStyle = '#d8902e';
        q.lineWidth = R * 0.05;
        q.beginPath();
        q.arc(0, 0, R * 0.95, 0, TAU);
        q.stroke();
        for (let i = 0; i < 24; i++) { q.fillStyle = '#fffbe0'; q.beginPath(); q.arc(Math.cos((i / 24) * TAU) * R * 0.95, Math.sin((i / 24) * TAU) * R * 0.95, R * 0.02, 0, TAU); q.fill(); }
        // little horses around it
        for (let i = 0; i < 6; i++) { q.save(); q.rotate((i / 6) * TAU + PI / 12); q.translate(0, -R * 0.66); q.scale(R * 0.0034, R * 0.0034); q.fillStyle = ['#8a5bff', '#ff4a6a', '#2f8fc8'][i % 3]; q.beginPath(); q.ellipse(0, 0, 30, 17, 0, 0, TAU); q.fill(); q.beginPath(); q.moveTo(18, -4); q.lineTo(30, -36); q.lineTo(50, -24); q.lineTo(44, -16); q.lineTo(34, -18); q.lineTo(30, 6); q.fill(); for (const [x, a] of [[-20, -6], [-10, 4], [14, -4], [22, 8]]) q.fillRect(x + a, 8, 6, 26); q.beginPath(); q.ellipse(-36, 2, 12, 5, 0.8, 0, TAU); q.fill(); q.restore(); }
        q.fillStyle = '#ff4a6a';
        q.beginPath();
        q.arc(0, 0, R * 0.34, 0, TAU);
        q.fill();
        q.fillStyle = '#ffce4a';
        q.beginPath();
        q.arc(0, 0, R * 0.28, 0, TAU);
        q.fill();
        catFace(q, 0, R * 0.03, R * 0.15, '#2a1650', '#ffe98a', '#2a1650');
      }, { rough: 0.35 }, 1024),
      shadedModel((b) => b.torus(r, 0.03, { rx: PI / 2, color: '#e0a02a', top: '#ffe88a', finish: 'metal', seg: 70 }), false),
    );
    return g;
  },
  // a trampoline
  jump: (r) => shadedModel((b) => {
    b.cyl(r * 0.86, r * 0.86, 0.04, { y: 0.06, color: '#2a2a5a', top: '#4a4a9a', seg: 36 });
    for (const k of [0.3, 0.58]) b.torus(r * k, 0.018, { y: 0.085, rx: PI / 2, color: '#8ff0ff', seg: 32 });
    b.sphere(r * 0.13, { y: 0.08, sy: 0.25, color: '#ffe46b', seg: 14 });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; b.sphere(0.085, { x: Math.cos(a) * r * 0.97, y: 0.07, z: Math.sin(a) * r * 0.97, sy: 0.8, color: i % 2 ? '#ffffff' : '#ff3f62', top: i % 2 ? '#ffffff' : '#ff9ab0', finish: 'gloss', seg: 10 }); }
    b.torus(r * 0.97, 0.055, { y: 0.06, rx: PI / 2, color: '#ff3f62', top: '#ff9ab0', finish: 'gloss', seg: 40 });
  }),
  // tins
  pin: (r, i) => {
    const g = new THREE.Group();
    const col = ['#ff4a6a', '#3fc8d8', '#ffc62e'][i % 3];
    g.add(shadedModel((b) => { b.cyl(r, r, 0.44, { y: 0.23, color: dark(col, 0.08), top: pale(col, 0.2), finish: 'gloss', seg: 26 }); b.cyl(r * 1.01, r * 1.01, 0.17, { y: 0.23, color: '#fff6e4', finish: 'satin', seg: 26 }); for (const y of [0.02, 0.44]) b.torus(r * 0.98, 0.02, { y, rx: PI / 2, color: '#c9cfe6', top: '#ffffff', finish: 'metal', seg: 26 }); b.cyl(r * 0.94, r * 0.94, 0.015, { y: 0.435, color: '#dfe3f2', finish: 'metal', seg: 24 }); b.sphere(0.045, { y: 0.21, z: r, sx: 1.2, sz: 0.3, color: col, seg: 8 }); for (const k of [-0.05, 0, 0.05]) b.sphere(0.02, { x: k, y: 0.27, z: r * 0.99, sz: 0.3, color: col, seg: 6 }); }));
    return g;
  },
};

void shaded;
export const THEMES_E: Theme[] = [sushi, blossom, pixels, jungle, fair];
