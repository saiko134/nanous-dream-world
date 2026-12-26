/**
 * Procedural canvas textures for the cat: iris, knit, pyjama stars,
 * strawberry seeds, velvet, ermine and a living galaxy cloth.
 */
import * as THREE from 'three';
import { mulberry32 } from '../core/util';

const cache = new Map<string, THREE.CanvasTexture>();

export function make(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat = 1) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  // kept in ordinary memory: what is only on the graphics chip can get lost on a phone (three/ownTexture.ts)
  const g = c.getContext('2d', { willReadFrequently: true })!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat !== 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
  }
  cache.set(key, t);
  return t;
}

export type Iris = 'amber' | 'celestial' | 'crimson' | 'violet' | 'emerald' | 'blossom' | 'frost' | 'nova' | 'lagoon' | 'berry' | 'sun' | 'tide' | 'glade' | 'boss' | 'moss' | 'sapphire' | 'sunset' | 'starlight' | 'union' | 'silver' | 'lava' | 'rainbow' | 'nebula' | 'crown';
/** glowing eyes: dark centre, colour, bright ring, colour, dark edge */
const GLOW_IRIS: Record<Exclude<Iris, 'amber'>, [string, string, string, string, string, string]> = {
  celestial: ['#120a2c', '#4a37a8', '#8f7cf2', '#e4c8ff', '#6f4bc4', '#1a0f3c'],
  crimson: ['#220106', '#6f0416', '#cf0f2a', '#ff7a45', '#a10a20', '#2b0208'],
  violet: ['#150a30', '#5a2fc0', '#a06bff', '#f0dcff', '#8a55ee', '#1d0f45'],
  emerald: ['#02160a', '#0b6a35', '#26cf66', '#d3ffc4', '#17a04c', '#032410'],
  blossom: ['#2a0616', '#9c1f56', '#f2649b', '#ffe0ec', '#d8437f', '#3a0a20'],
  frost: ['#04142c', '#1a5fae', '#55b9f5', '#eefcff', '#3a8edb', '#0a2144'],
  nova: ['#1c0a02', '#a13c06', '#ff8a1e', '#ffe9b0', '#e8630d', '#2c1002'],
  lagoon: ['#021a1e', '#04707a', '#17c9c0', '#dcfff2', '#0f94a6', '#04262e'],
  berry: ['#260416', '#a81a5c', '#ff5f9f', '#fff0c9', '#e23a7f', '#36081f'],
  sun: ['#1f0f02', '#94560a', '#f7b32b', '#fff6c8', '#d98a10', '#2d1803'],
  tide: ['#031417', '#0a5a66', '#1fc2b0', '#fff0a8', '#e39a2a', '#2a1404'],
  glade: ['#0c0a26', '#4a2fb0', '#5fd38a', '#f4ffc8', '#8f6bff', '#170c3a'],
  moss: ['#141a06', '#4a6420', '#8fb84a', '#e6f3a8', '#6d9434', '#1e2a0c'],
  sapphire: ['#020a24', '#0c2f8a', '#1f62e0', '#8fc4ff', '#1746b0', '#061238'],
  sunset: ['#1c0630', '#7a1f86', '#ff6a3a', '#ffdf8a', '#f0407a', '#2c0a38'],
  union: ['#081a4c', '#123a9c', '#e0203c', '#ffffff', '#2f5fd8', '#061034'],
  starlight: ['#0a1030', '#22348a', '#ffcf3a', '#fffbe0', '#4a63d8', '#080d28'],
  silver: ['#0c0e14', '#3c4252', '#98a2b6', '#e8edf6', '#687286', '#181b24'],
  lava: ['#1a0400', '#8f1a04', '#ff5a14', '#ffe08a', '#d9300a', '#2a0600'],
  rainbow: ['#1a0a24', '#7a35d6', '#ff5fae', '#fff3b0', '#22c8e0', '#180a2c'],
  nebula: ['#070418', '#2a1a78', '#8a4be0', '#ffd0f4', '#3f6be8', '#0c0626'],
  crown: ['#2a0610', '#a0122e', '#ffcf5a', '#fffbe0', '#1c4fc0', '#0a1436'],
  boss: ['#1c0212', '#a00f5e', '#ff3f98', '#ffeeb0', '#e8247f', '#2c041e'],
};

/** Amber-gold iris with fine radial striations (pupil is drawn in the shader). */
export function irisTexture(variant: Iris = 'amber') {
  return make('iris-' + variant, 256, (g, s) => {
    const c = s / 2;
    g.fillStyle = '#050308';
    g.fillRect(0, 0, s, s);
    const grd = g.createRadialGradient(c, c, s * 0.08, c, c, c);
    if (variant === 'amber') {
      grd.addColorStop(0, '#24160a');
      grd.addColorStop(0.32, '#6b3f10');
      grd.addColorStop(0.52, '#c4841f');
      grd.addColorStop(0.7, '#eeb948');
      grd.addColorStop(0.84, '#f8d77e');
      grd.addColorStop(0.93, '#9a6417');
      grd.addColorStop(1, '#2c1806');
    } else {
      const at = [0, 0.4, 0.62, 0.8, 0.92, 1];
      GLOW_IRIS[variant].forEach((c, i) => grd.addColorStop(at[i], c));
    }
    g.fillStyle = grd;
    g.beginPath();
    g.arc(c, c, c, 0, Math.PI * 2);
    g.fill();
    if (variant === 'rainbow') {
      // all the way round
      const wheel = g.createConicGradient(0, c, c);
      ['#ff5a6e', '#ffb03a', '#ffe95a', '#5fe08a', '#3fc6ff', '#8f6bff', '#ff6fd0', '#ff5a6e'].forEach((x, i) => wheel.addColorStop(i / 7, x));
      g.fillStyle = wheel;
      g.beginPath();
      g.arc(c, c, c * 0.93, 0, Math.PI * 2);
      g.fill();
    } else if (variant === 'nebula') {
      const q = mulberry32(31);
      for (let i = 0; i < 46; i++) {
        const a = q() * Math.PI * 2;
        const d = c * (0.5 + q() * 0.36);
        g.globalAlpha = 0.5 + q() * 0.5;
        g.fillStyle = i % 5 ? '#ffffff' : '#ffd0f4';
        g.beginPath();
        g.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, 0.8 + q() * 2.4, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    const r = mulberry32(7);
    for (let i = 0; i < 220; i++) {
      const a = r() * Math.PI * 2;
      const r0 = c * (0.3 + r() * 0.15);
      const r1 = c * (0.78 + r() * 0.14);
      g.strokeStyle = r() < 0.55 ? `rgba(255,236,170,${0.08 + r() * 0.12})` : `rgba(70,35,5,${0.1 + r() * 0.15})`;
      if (variant !== 'amber') g.strokeStyle = r() < 0.6 ? `rgba(240,235,255,${0.1 + r() * 0.15})` : `rgba(10,5,30,0.2)`;
      g.lineWidth = 0.8 + r() * 1.6;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      g.lineTo(c + Math.cos(a + (r() - 0.5) * 0.08) * r1, c + Math.sin(a) * r1);
      g.stroke();
    }
    // warm inner glow around the pupil
    const glow = g.createRadialGradient(c, c, c * 0.3, c, c, c * 0.75);
    glow.addColorStop(0, variant === 'amber' ? 'rgba(255,190,80,0.0)' : 'rgba(200,170,255,0)');
    glow.addColorStop(0.5, variant === 'amber' ? 'rgba(255,200,90,0.28)' : 'rgba(210,190,255,0.3)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, s, s);
    // limbal ring
    g.strokeStyle = 'rgba(20,10,4,0.85)';
    g.lineWidth = s * 0.035;
    g.beginPath();
    g.arc(c, c, c - s * 0.018, 0, Math.PI * 2);
    g.stroke();
  });
}

export function knitTexture(base: string, light: string) {
  return make(
    `knit-${base}-${light}`,
    256,
    (g, s) => {
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      const cols = 16;
      const w = s / cols;
      for (let x = 0; x < cols; x++) {
        for (let y = 0; y < cols * 1.5; y++) {
          const cx = x * w + w / 2;
          const cy = y * (w * 0.7);
          g.fillStyle = (x + y) % 2 ? light : 'rgba(255,255,255,0.12)';
          g.beginPath();
          g.ellipse(cx - w * 0.2, cy, w * 0.26, w * 0.42, -0.5, 0, Math.PI * 2);
          g.fill();
          g.beginPath();
          g.ellipse(cx + w * 0.2, cy, w * 0.26, w * 0.42, 0.5, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.fillStyle = 'rgba(0,0,0,0.08)';
      for (let x = 0; x < cols; x++) g.fillRect(x * w - 1, 0, 2, s);
    },
    1,
  );
}

export function pyjamaTexture() {
  return make('pyjama', 256, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s);
    grd.addColorStop(0, '#c9d8ff');
    grd.addColorStop(1, '#a9bdf5');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    // soft stripes
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (let x = 0; x < s; x += 32) g.fillRect(x, 0, 10, s);
    const r = mulberry32(3);
    for (let i = 0; i < 26; i++) {
      const x = r() * s;
      const y = r() * s;
      const k = 5 + r() * 6;
      drawStar(g, x, y, k, k * 0.45, i % 3 === 0 ? '#ffe39a' : '#ffffff');
    }
    for (let i = 0; i < 6; i++) {
      const x = r() * s;
      const y = r() * s;
      g.fillStyle = '#fff1c4';
      g.beginPath();
      g.arc(x, y, 7, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#b4c6f8';
      g.beginPath();
      g.arc(x + 3, y - 2, 6, 0, Math.PI * 2);
      g.fill();
    }
  });
}

export function strawberryTexture() {
  return make('strawberry', 256, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s);
    grd.addColorStop(0, '#ff5a74');
    grd.addColorStop(1, '#d82b4c');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    const step = 22;
    for (let y = 0; y < s + step; y += step) {
      for (let x = 0; x < s + step; x += step) {
        const ox = (y / step) % 2 ? step / 2 : 0;
        const cx = x + ox;
        const cy = y;
        g.fillStyle = 'rgba(150,10,40,0.35)';
        g.beginPath();
        g.ellipse(cx, cy + 1, 3.2, 4.6, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#ffe58a';
        g.beginPath();
        g.ellipse(cx, cy, 2.2, 3.4, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}

/* ---------------- Doomsday outfits ---------------- */

/** brushed, battle-worn steel */
export function steelTexture() {
  return make('steel', 512, (g, s) => {
    g.fillStyle = '#c3ccd4';
    g.fillRect(0, 0, s, s);
    const r = mulberry32(31);
    for (let i = 0; i < 2600; i++) {
      const w = 20 + r() * 120;
      g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.03 + r() * 0.06})` : `rgba(40,52,66,${0.03 + r() * 0.06})`;
      g.fillRect(r() * s - 40, r() * s, w, 0.7 + r());
    }
    for (let i = 0; i < 16; i++) {
      const x = r() * s;
      const y = r() * s;
      const k = 30 + r() * 80;
      const grd = g.createRadialGradient(x, y, 0, x, y, k);
      grd.addColorStop(0, 'rgba(46,58,72,0.2)');
      grd.addColorStop(1, 'rgba(46,58,72,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, s, s);
    }
    // a few honest scratches, each with a lit edge
    for (let i = 0; i < 16; i++) {
      const x = r() * s;
      const y = r() * s;
      const a = -0.9 + r() * 0.9;
      const l = 18 + r() * 60;
      for (const [o, c] of [[1.4, 'rgba(255,255,255,0.65)'], [0, 'rgba(38,48,60,0.6)']] as const) {
        g.strokeStyle = c;
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(x, y + o);
        g.lineTo(x + Math.cos(a) * l, y + o + Math.sin(a) * l);
        g.stroke();
      }
    }
  });
}

/** heavy woven cloth with soft shading in the folds */
export function weaveTexture(base: string, light: string, dark: string) {
  return make(
    `weave-${base}`,
    256,
    (g, s) => {
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      const r = mulberry32(17);
      for (let y = 0; y < s; y += 4)
        for (let x = 0; x < s; x += 4) {
          g.globalAlpha = 0.06 + r() * 0.2;
          g.fillStyle = r() < 0.5 ? light : dark;
          // threads run both ways
          if ((x + y) % 8) g.fillRect(x, y, 5, 2);
          else g.fillRect(x, y, 2, 5);
        }
      g.globalAlpha = 1;
    },
    3,
  );
}

/** Crimson Hex: dark leather panels, stitched seams and a faint net of hexagons */
export function hexLeatherTexture() {
  return make('hexLeather', 512, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s);
    grd.addColorStop(0, '#a3142f');
    grd.addColorStop(0.5, '#7d0c24');
    grd.addColorStop(1, '#4c0617');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(255,120,130,0.13)';
    g.lineWidth = 1.6;
    const R = 17;
    for (let row = 0; row * R * 1.5 < s + R; row++)
      for (let col = 0; col * R * 1.732 < s + R; col++) {
        const cx = col * R * 1.732 + (row % 2 ? R * 0.866 : 0);
        const cy = row * R * 1.5;
        g.beginPath();
        for (let k = 0; k < 6; k++) g.lineTo(cx + Math.cos((k / 6 + 1 / 12) * Math.PI * 2) * R, cy + Math.sin((k / 6 + 1 / 12) * Math.PI * 2) * R);
        g.closePath();
        g.stroke();
      }
    // corset panels: seams curve towards the waist (the middle of the canvas is the front)
    for (let i = -5; i <= 5; i++) {
      const x = s / 2 + i * 47;
      const bend = i * 13;
      const path = () => {
        g.beginPath();
        g.moveTo(x, -4);
        g.quadraticCurveTo(x - bend, s * 0.55, x + bend * 0.3, s + 4);
      };
      path();
      g.strokeStyle = 'rgba(30,0,8,0.75)';
      g.lineWidth = 6;
      g.stroke();
      g.save();
      g.translate(3.2, 0);
      path();
      g.strokeStyle = 'rgba(255,130,140,0.4)';
      g.lineWidth = 1.6;
      g.stroke();
      g.restore();
      path();
      g.setLineDash([7, 8]);
      g.strokeStyle = 'rgba(255,190,150,0.55)';
      g.lineWidth = 1.6;
      g.stroke();
      g.setLineDash([]);
    }
  });
}

/** draws the suit's line work; used twice: as faint silver on black and as the glow */
function suitLines(g: CanvasRenderingContext2D, s: number, line: string, bright: string, k: number) {
  const m = s / 2;
  const seg = (pts: [number, number][], w: number, c: string) => {
    for (const side of [1, -1]) {
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(m + x * side * s, y * s) : g.moveTo(m + x * side * s, y * s)));
      g.strokeStyle = c;
      g.lineWidth = w * k;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.stroke();
    }
  };
  // chevrons over the chest, long lines down the flanks (y = 0 is the neck)
  for (let i = 0; i < 4; i++) seg([[0, 0.2 + i * 0.1], [0.07, 0.13 + i * 0.1], [0.145, 0.16 + i * 0.09]], i === 0 ? 7 : 4.5, i === 0 ? bright : line);
  seg([[0.03, 0], [0.09, 0.09], [0.17, 0.12], [0.21, 0.32], [0.17, 0.62], [0.2, 1]], 6, bright);
  seg([[0.26, 0], [0.24, 0.2], [0.29, 0.45], [0.25, 0.75], [0.28, 1]], 4, line);
  seg([[0.34, 0], [0.36, 0.3], [0.33, 0.6], [0.36, 1]], 4, line);
  seg([[0.42, 0.05], [0.45, 0.35], [0.42, 0.7], [0.45, 1]], 6, bright);
  seg([[0, 0.62], [0.06, 0.55], [0.14, 0.6]], 5, line);
  seg([[0, 0.72], [0.05, 0.66], [0.13, 0.7]], 3.5, line);
  // little triangles, the family pattern
  for (let r = 0; r < 9; r++)
    for (const [x0, n] of [[0.235, 1], [0.31, 1], [0.39, 1], [0.485, 1]] as const)
      for (let j = 0; j < n; j++)
        for (const side of [1, -1]) {
          const x = m + side * (x0 + j * 0.02) * s;
          const y = (0.08 + r * 0.105) * s;
          const q = 0.009 * s * (0.75 + 0.25 * k);
          g.fillStyle = r % 3 === 1 ? bright : line;
          g.beginPath();
          g.moveTo(x, y - q);
          g.lineTo(x + q, y + q * 0.8);
          g.lineTo(x - q, y + q * 0.8);
          g.fill();
        }
}

/** Panther Princess: a black suit of tiny woven scales */
export function pantherSuitTexture() {
  return make('pantherSuit', 1024, (g, s) => {
    g.fillStyle = '#17151f';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 8)
      for (let x = (y / 8) % 2 ? 4 : 0; x < s; x += 8) {
        g.fillStyle = 'rgba(150,140,190,0.13)';
        g.fillRect(x, y, 3.4, 3.4);
      }
    suitLines(g, s, '#8f8aa6', '#d9d5ea', 1);
  });
}
export function pantherGlowTexture() {
  return make('pantherGlow', 1024, (g, s) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, s, s);
    g.shadowColor = '#8b4dff';
    g.shadowBlur = 16;
    suitLines(g, s, '#5a2fc0', '#b98cff', 0.8);
  });
}

/** Dr. Dudley: a spell drawn on the floor; white, the material colours it */
export function runeTexture() {
  return make('rune', 1024, (g, s) => {
    const c = s / 2;
    g.translate(c, c);
    g.strokeStyle = '#fff';
    g.fillStyle = '#fff';
    g.shadowColor = '#fff';
    g.shadowBlur = 14;
    const ring = (r: number, w: number) => {
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();
    };
    ring(480, 12);
    ring(452, 5);
    ring(372, 8);
    ring(236, 6);
    // two triangles and a hexagon between the rings
    for (const [n, step, r, w] of [[6, 2, 372, 7], [6, 1, 372, 5]] as const) {
      g.lineWidth = w;
      for (let k = 0; k < step; k++) {
        g.beginPath();
        for (let i = 0; i <= n / step; i++) {
          const a = ((i * step + k) / n) * Math.PI * 2 - Math.PI / 2;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.stroke();
      }
    }
    // the script of the spell: paw prints, fish bones and little marks
    const N = 18;
    for (let i = 0; i < N; i++) {
      g.save();
      g.rotate((i / N) * Math.PI * 2);
      g.translate(0, -412);
      g.scale(1.15, 1.15);
      g.lineWidth = 7;
      if (i % 3 === 0) {
        for (const [x, y, r] of [[0, 9, 11], [-15, -4, 5.5], [-6, -14, 5.5], [6, -14, 5.5], [15, -4, 5.5]]) {
          g.beginPath();
          g.arc(x, y, r, 0, Math.PI * 2);
          g.fill();
        }
      } else if (i % 3 === 1) {
        g.beginPath();
        g.moveTo(-22, 0);
        g.lineTo(16, 0);
        for (const x of [-10, -1, 8]) {
          g.moveTo(x - 4, -10);
          g.lineTo(x, 0);
          g.lineTo(x - 4, 10);
        }
        g.moveTo(-22, 0);
        g.lineTo(-31, -9);
        g.moveTo(-22, 0);
        g.lineTo(-31, 9);
        g.stroke();
        g.beginPath();
        g.arc(23, 0, 8, 0, Math.PI * 2);
        g.fill();
      } else {
        g.beginPath();
        g.moveTo(-12, 12);
        g.lineTo(0, -14);
        g.lineTo(12, 12);
        g.moveTo(-7, 2);
        g.lineTo(7, 2);
        g.stroke();
      }
      g.restore();
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      g.beginPath();
      g.arc(Math.cos(a) * 372, Math.sin(a) * 372, 15, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** Star Visor: a band of light from pink to blue with a scan line pattern */
export function visorTexture() {
  return make('visor', 256, (g, s) => {
    const grd = g.createLinearGradient(0, 0, s, 0);
    grd.addColorStop(0, '#3fd8ff');
    grd.addColorStop(0.3, '#6f7bff');
    grd.addColorStop(0.55, '#c25bff');
    grd.addColorStop(1, '#ff5fae');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    const up = g.createLinearGradient(0, 0, 0, s);
    up.addColorStop(0, 'rgba(255,255,255,0.75)');
    up.addColorStop(0.24, 'rgba(255,255,255,0.1)');
    up.addColorStop(0.75, 'rgba(20,0,60,0)');
    up.addColorStop(1, 'rgba(20,0,60,0.35)');
    g.fillStyle = up;
    g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(255,255,255,0.09)';
    for (let y = 0; y < s; y += 16) g.fillRect(0, y, s, 6);
  });
}

export function velvetTexture(base = '#8a1f3d') {
  return make('velvet-' + base, 128, (g, s) => {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    const r = mulberry32(5);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
      g.fillRect(r() * s, r() * s, 2, 2);
    }
  });
}

export function ermineTexture() {
  return make('ermine', 128, (g, s) => {
    g.fillStyle = '#fbf7f1';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 32) {
      for (let x = (y / 32) % 2 ? 16 : 0; x < s; x += 32) {
        g.fillStyle = '#1b1620';
        g.beginPath();
        g.moveTo(x + 16, y + 6);
        g.quadraticCurveTo(x + 21, y + 16, x + 16, y + 24);
        g.quadraticCurveTo(x + 11, y + 16, x + 16, y + 6);
        g.fill();
      }
    }
  });
}

export function galaxyTexture() {
  return make('galaxy', 512, (g, s) => {
    const grd = g.createLinearGradient(0, 0, s, s);
    grd.addColorStop(0, '#1b1150');
    grd.addColorStop(0.45, '#3b2190');
    grd.addColorStop(0.7, '#7a3aa8');
    grd.addColorStop(1, '#1a0f3c');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    const r = mulberry32(42);
    for (let i = 0; i < 14; i++) {
      const x = r() * s;
      const y = r() * s;
      const rad = 40 + r() * 110;
      const n = g.createRadialGradient(x, y, 0, x, y, rad);
      n.addColorStop(0, `rgba(${200 + r() * 55},${120 + r() * 80},255,0.22)`);
      n.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = n;
      g.fillRect(0, 0, s, s);
    }
    for (let i = 0; i < 420; i++) {
      const a = r();
      g.fillStyle = `rgba(255,255,255,${0.3 + a * 0.7})`;
      const k = a > 0.96 ? 2.2 : a > 0.8 ? 1.4 : 0.8;
      g.beginPath();
      g.arc(r() * s, r() * s, k, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 14; i++) drawStar(g, r() * s, r() * s, 7, 2.5, '#fff6d8');
  });
}

export function drawStar(g: CanvasRenderingContext2D, x: number, y: number, R: number, r: number, color: string, points = 5) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? R : r;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
}
