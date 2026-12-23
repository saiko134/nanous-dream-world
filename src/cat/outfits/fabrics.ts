/**
 * Fabrics of the album outfits, all drawn by hand on a canvas: lacquered
 * plates, blossom silk, frost, space suit panels, fish scales, waffles, linen,
 * the light on the floor and the little things that drift through the air.
 */
import * as THREE from 'three';
import { dice } from '../dress';
import { drawStar, make } from '../textures';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** a drawing that repeats in both directions */
function tile(key: string, size: number, draw: (g: G, s: number) => void) {
  const t = make(key, size, draw);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** the same drawing nine times, so what sticks out on one side comes back on the other */
function around(g: G, s: number, x: number, y: number, r: number, draw: () => void) {
  for (const dx of [-s, 0, s])
    for (const dy of [-s, 0, s]) {
      if (x + dx < -r || x + dx > s + r || y + dy < -r || y + dy > s + r) continue;
      g.save();
      g.translate(x + dx, y + dy);
      draw();
      g.restore();
    }
}
const line = (g: G, pts: [number, number][], w: number, c: string) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const ring = (g: G, r: number, w: number, c = '#fff') => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.stroke();
};
const dot = (g: G, x: number, y: number, r: number, c = '#fff') => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
function speckle(g: G, s: number, n: number, light: string, dark: string, size = 2) {
  const r = dice(9);
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? light : dark;
    g.fillRect(r() * s, r() * s, size, size);
  }
}

/* ---------------- cherry blossom ---------------- */

/** one petal with its little notch, foot at the origin, pointing up */
function petalPath(g: G, r: number) {
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-0.52 * r, -0.28 * r, -0.44 * r, -0.92 * r, -0.13 * r, -r);
  g.lineTo(0, -0.84 * r);
  g.lineTo(0.13 * r, -r);
  g.bezierCurveTo(0.44 * r, -0.92 * r, 0.52 * r, -0.28 * r, 0, 0);
}
export function drawBlossom(g: G, r: number, inside: string, outside: string, edge?: string) {
  for (let i = 0; i < 5; i++) {
    g.save();
    g.rotate((i / 5) * TAU);
    const grd = g.createLinearGradient(0, 0, 0, -r);
    grd.addColorStop(0, inside);
    grd.addColorStop(0.75, outside);
    g.fillStyle = grd;
    petalPath(g, r);
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = r * 0.055;
      g.stroke();
    }
    g.restore();
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    const k = i % 2 ? 0.3 : 0.4;
    line(g, [[0, 0], [Math.cos(a) * r * k, Math.sin(a) * r * k]], r * 0.03, '#fff3c4');
    dot(g, Math.cos(a) * r * k, Math.sin(a) * r * k, r * 0.05, '#ffd76a');
  }
}

/** one row of lacquered plates, laced together with silk: eight plates wide */
export const lamellar = (key: string, c: [string, string, string], silk: string) =>
  tile('lame-' + key, 512, (g, s) => {
    const w = s / 8;
    for (let i = 0; i < 8; i++) {
      const x = i * w;
      const grd = g.createLinearGradient(0, 0, 0, s);
      grd.addColorStop(0, c[2]);
      grd.addColorStop(0.18, c[1]);
      grd.addColorStop(0.42, c[0]);
      grd.addColorStop(0.72, c[1]);
      grd.addColorStop(1, c[2]);
      g.fillStyle = grd;
      g.fillRect(x, 0, w, s);
      // every plate is a little round: light on one side, shade on the other
      const side = g.createLinearGradient(x, 0, x + w, 0);
      side.addColorStop(0, 'rgba(0,0,0,0.7)');
      side.addColorStop(0.14, 'rgba(255,170,150,0.3)');
      side.addColorStop(0.35, 'rgba(255,255,255,0)');
      side.addColorStop(0.8, 'rgba(0,0,0,0.2)');
      side.addColorStop(1, 'rgba(0,0,0,0.7)');
      g.fillStyle = side;
      g.fillRect(x, 0, w, s);
    }
    // silk cords: pairs that hang down, and a braid along the bottom
    for (let i = 0; i < 4; i++) {
      const x = i * w * 2 + w;
      for (const d of [-9, 9]) {
        line(g, [[x + d, -10], [x + d, 300]], 17, 'rgba(40,0,10,0.6)');
        line(g, [[x + d, -10], [x + d, 294]], 11, silk);
        for (let y = -8; y < 290; y += 13) line(g, [[x + d - 5, y], [x + d + 5, y + 7]], 2.4, 'rgba(110,30,20,0.55)');
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = i * (w / 2) + w / 4;
      for (const k of [1, -1]) {
        line(g, [[x - 13 * k, 336], [x + 13 * k, 366]], 13, 'rgba(40,0,10,0.4)');
        line(g, [[x - 13 * k, 334], [x + 13 * k, 362]], 7, silk);
      }
    }
    const rim = g.createLinearGradient(0, 398, 0, s);
    for (const [k, v] of [[0, '#7d4b0e'], [0.12, '#fff0b8'], [0.35, '#eab74a'], [0.75, '#c08a2a'], [1, '#6a3d08']] as const) rim.addColorStop(k, v);
    g.fillStyle = rim;
    g.fillRect(0, 398, s, s - 398);
    for (let i = 0; i < 16; i++) {
      dot(g, i * 32 + 16, 456, 8.5, '#8a5614');
      dot(g, i * 32 + 14, 453, 5, '#fff2c0');
    }
  });

/** dark silk with blossoms on golden branches */
export const blossomSilk = () =>
  tile('blossomSilk', 512, (g, s) => {
    g.fillStyle = '#3a1238';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) {
      g.fillStyle = y % 8 ? 'rgba(255,190,230,0.05)' : 'rgba(0,0,0,0.14)';
      g.fillRect(0, y, s, 2);
    }
    const r = dice(77);
    // clouds of gold dust
    for (let i = 0; i < 500; i++) dot(g, r() * s, r() * s, 0.6 + r() * 1.4, 'rgba(255,214,130,0.55)');
    const spots: [number, number, number][] = [[90, 100, 46], [250, 60, 30], [390, 150, 52], [160, 260, 36], [300, 300, 46], [450, 330, 32], [70, 400, 50], [230, 440, 32], [380, 470, 44]];
    spots.forEach(([x, y, q], i) =>
      around(g, s, x, y, 90, () => {
        line(g, [[-70, 26], [-30, 10], [0, 0], [40, -22], [72, -26]], 4, '#e0a743');
        g.rotate(i);
        drawBlossom(g, q, '#ff7fae', '#ffd9e6', 'rgba(255,255,255,0.7)');
      }),
    );
    for (let i = 0; i < 26; i++) {
      const x = r() * s;
      const y = r() * s;
      const a = r() * TAU;
      around(g, s, x, y, 20, () => {
        g.rotate(a);
        g.fillStyle = '#ffc3d8';
        petalPath(g, 15);
        g.fill();
      });
    }
  });

/** blossoms that have come down in a ring around the cat */
export const petalFloor = () =>
  make('petalFloor', 1024, (g, s) => {
    g.translate(s / 2, s / 2);
    const r = dice(21);
    const glow = g.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 0.5);
    glow.addColorStop(0, 'rgba(255,190,215,0)');
    glow.addColorStop(0.6, 'rgba(255,190,215,0.4)');
    glow.addColorStop(1, 'rgba(255,190,215,0)');
    g.fillStyle = glow;
    g.fillRect(-s / 2, -s / 2, s, s);
    for (let i = 0; i < 260; i++) {
      const a = r() * TAU;
      const d = s * (0.25 + 0.2 * Math.sqrt(r()) + (r() - 0.5) * 0.06);
      g.save();
      g.translate(Math.cos(a) * d, Math.sin(a) * d);
      g.rotate(r() * TAU);
      if (i % 13 === 0) drawBlossom(g, 30 + r() * 10, '#ff86b0', '#ffe3ec');
      else {
        g.shadowColor = 'rgba(120,20,70,0.35)';
        g.shadowBlur = 5;
        g.shadowOffsetY = 3;
        g.scale(0.6 + r() * 0.5, 1);
        g.fillStyle = ['#ffc2d6', '#ffdfe9', '#ff9fc0', '#fff1f5'][Math.floor(r() * 4)];
        petalPath(g, 17 + r() * 11);
        g.fill();
      }
      g.restore();
    }
  });
export const petalDot = () =>
  make('petalDot', 64, (g) => {
    g.translate(32, 60);
    const grd = g.createLinearGradient(0, 0, 0, -56);
    grd.addColorStop(0, '#ffb5cf');
    grd.addColorStop(1, '#ffffff');
    g.fillStyle = grd;
    petalPath(g, 56);
    g.fill();
  });

/* ---------------- frost ---------------- */

export function flake(g: G, r: number, w: number, c = '#fff', kind = 0) {
  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i / 6) * TAU);
    line(g, [[0, 0], [0, -r]], w, c);
    for (const [at, len] of kind ? [[0.32, 0.2], [0.55, 0.34], [0.78, 0.2]] : [[0.42, 0.3], [0.7, 0.24]])
      for (const s of [1, -1]) line(g, [[0, -r * at], [r * len * s, -r * (at + len * 0.72)]], w * 0.8, c);
    if (kind) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, -r * 1.12);
      g.lineTo(w * 1.3, -r);
      g.lineTo(0, -r * 0.88);
      g.lineTo(-w * 1.3, -r);
      g.fill();
    }
    g.restore();
  }
  g.strokeStyle = c;
  g.lineWidth = w * 0.7;
  g.beginPath();
  for (let i = 0; i <= 6; i++) g.lineTo(Math.sin((i / 6) * TAU) * r * 0.24, Math.cos((i / 6) * TAU) * r * 0.24);
  g.stroke();
}

/** the winter cloak: midnight at the shoulders, ice at the hem */
export const frostCloak = () =>
  make('frostCloak', 1024, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s);
    for (const [k, c] of [[0, '#101c52'], [0.35, '#1c3f96'], [0.68, '#3f8bdc'], [0.9, '#a5e2ff'], [1, '#e8fbff']] as const) grd.addColorStop(k, c);
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    speckle(g, s, 9000, 'rgba(255,255,255,0.05)', 'rgba(0,10,60,0.07)');
    const r = dice(5);
    // northern lights
    for (let i = 0; i < 7; i++) {
      const y = s * (0.1 + 0.07 * i);
      g.save();
      g.globalCompositeOperation = 'lighter';
      const b = g.createLinearGradient(0, y - 50, 0, y + 50);
      b.addColorStop(0, 'rgba(90,255,220,0)');
      b.addColorStop(0.5, i % 2 ? 'rgba(90,255,220,0.13)' : 'rgba(170,120,255,0.16)');
      b.addColorStop(1, 'rgba(90,255,220,0)');
      g.strokeStyle = b;
      g.lineWidth = 60;
      g.beginPath();
      for (let x = -40; x <= s + 40; x += 20) g.lineTo(x, y + Math.sin(x / 90 + i * 2) * 26);
      g.stroke();
      g.restore();
    }
    g.shadowColor = '#bfefff';
    for (let i = 0; i < 46; i++) {
      const y = s * (0.1 + 0.86 * Math.sqrt(r()));
      const q = 12 + (y / s) * 46 * (0.5 + r() * 0.8);
      g.save();
      g.globalAlpha = 0.45 + 0.5 * r();
      g.translate(r() * s, y);
      g.rotate(r() * TAU);
      g.shadowBlur = 10;
      flake(g, q, Math.max(1.6, q * 0.07), '#ffffff', i % 2);
      g.restore();
    }
    for (let i = 0; i < 700; i++) dot(g, r() * s, r() * s, 0.6 + r() * 1.6, 'rgba(255,255,255,0.7)');
    // frost that climbs up from the hem
    for (let i = 0; i < 90; i++) {
      const x = (i / 90) * s;
      const h = 50 + r() * 110;
      line(g, [[x, s], [x + (r() - 0.5) * 30, s - h]], 2, 'rgba(255,255,255,0.65)');
      for (let k = 0.3; k < 1; k += 0.2) for (const d of [1, -1]) line(g, [[x, s - h * k], [x + d * 14 * (1.1 - k), s - h * k - 14]], 1.5, 'rgba(255,255,255,0.5)');
    }
  });

/** royal blue velvet with silver embroidery */
export const frostVelvet = () =>
  tile('frostVelvet', 512, (g, s) => {
    g.fillStyle = '#1d3f9c';
    g.fillRect(0, 0, s, s);
    speckle(g, s, 6000, 'rgba(255,255,255,0.045)', 'rgba(0,0,40,0.08)');
    for (const [x, y, q, k] of [[128, 128, 74, 1], [384, 384, 74, 1], [384, 128, 36, 0], [128, 384, 36, 0]] as const)
      around(g, s, x, y, 100, () => {
        g.shadowColor = '#7fc4ff';
        g.shadowBlur = 8;
        flake(g, q, q * 0.085, '#e6f3ff', k);
      });
    // curls of silver thread in between
    for (const [x, y, a] of [[256, 0, 0], [0, 256, 1.57], [256, 256, 0.78], [0, 0, 0.78]] as const)
      around(g, s, x, y, 70, () => {
        g.rotate(a);
        g.strokeStyle = '#a9c9f5';
        g.lineWidth = 4;
        for (const m of [1, -1]) {
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(20 * m, -40, 58 * m, -34, 46 * m, -8);
          g.bezierCurveTo(38 * m, 8, 24 * m, -4, 32 * m, -14);
          g.stroke();
        }
        dot(g, 0, 0, 7, '#ffffff');
      });
  });

export const flakeFloor = () =>
  make('flakeFloor', 1024, (g, s) => {
    g.translate(s / 2, s / 2);
    const ice = g.createRadialGradient(0, 0, 0, 0, 0, s * 0.49);
    ice.addColorStop(0, 'rgba(190,238,255,0.75)');
    ice.addColorStop(0.7, 'rgba(150,215,255,0.5)');
    ice.addColorStop(0.92, 'rgba(230,250,255,0.55)');
    ice.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = ice;
    const r = dice(12);
    g.beginPath();
    for (let i = 0; i <= 72; i++) {
      const q = s * (0.44 + (i % 3 === 0 ? 0.05 : 0) - r() * 0.035);
      g.lineTo(Math.cos((i / 72) * TAU) * q, Math.sin((i / 72) * TAU) * q);
    }
    g.fill();
    // cracks
    for (let i = 0; i < 16; i++) {
      let a = r() * TAU;
      let q = s * 0.1;
      const pts: [number, number][] = [];
      while (q < s * 0.43) {
        pts.push([Math.cos(a) * q, Math.sin(a) * q]);
        q += 26;
        a += (r() - 0.5) * 0.24;
      }
      line(g, pts, 2.2, 'rgba(255,255,255,0.55)');
    }
    g.shadowColor = '#7fd2ff';
    g.shadowBlur = 16;
    flake(g, s * 0.4, 13, '#ffffff', 1);
    for (let i = 0; i < 12; i++) {
      g.save();
      g.rotate(((i + 0.5) / 12) * TAU);
      g.translate(0, -s * 0.34);
      flake(g, 34, 5, '#f2fcff', i % 2);
      g.restore();
    }
    ring(g, s * 0.43, 4, 'rgba(255,255,255,0.8)');
  });
export const flakeDot = () =>
  make('flakeDot', 64, (g) => {
    g.translate(32, 32);
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, 30);
    grd.addColorStop(0, 'rgba(255,255,255,0.6)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(-32, -32, 64, 64);
    flake(g, 25, 4.4, '#fff', 0);
  });

/* ---------------- space ---------------- */

/** the space suit around the body; the middle of the drawing is the front */
export const suitPanels = () =>
  make('suitPanels', 1024, (g, s) => {
    g.fillStyle = '#f3f4fa';
    g.fillRect(0, 0, s, s);
    const m = s / 2;
    // soft padding: a grid of cushions
    const n = 16;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n * 2; x++) {
        const w = s / (n * 2);
        const h = s / n;
        const grd = g.createRadialGradient((x + 0.5) * w, (y + 0.45) * h, 2, (x + 0.5) * w, (y + 0.5) * h, h * 0.62);
        grd.addColorStop(0, 'rgba(255,255,255,0.9)');
        grd.addColorStop(0.7, 'rgba(226,229,242,0.55)');
        grd.addColorStop(1, 'rgba(150,156,190,0.75)');
        g.fillStyle = grd;
        g.fillRect(x * w, y * h, w, h);
      }
    // orange panels down the sides, with a navy edge
    for (const d of [-1, 1]) {
      const x = m + d * s * 0.235;
      for (const [w, c] of [[88, '#1f2a5c'], [70, '#ff7a1c']] as const) {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(x - w * 0.42, 0);
        g.lineTo(x + w * 0.42, 0);
        g.lineTo(x + w * 0.62, s);
        g.lineTo(x - w * 0.62, s);
        g.fill();
      }
      for (let y = 26; y < s; y += 52) {
        g.fillStyle = 'rgba(255,220,170,0.5)';
        g.fillRect(x - 24, y, 48, 5);
      }
    }
    // seams with stitches
    for (const y of [0.2, 0.47, 0.74]) {
      line(g, [[0, y * s], [s, y * s]], 9, '#1f2a5c');
      g.setLineDash([12, 11]);
      line(g, [[0, y * s + 13], [s, y * s + 13]], 3, '#8f96bd');
      g.setLineDash([]);
    }
    // mission patches at the back
    for (const [x, y, c] of [[90, 330, '#ff7a1c'], [s - 90, 330, '#2f6bff']] as const) {
      g.save();
      g.translate(x, y);
      dot(g, 0, 0, 62, '#1f2a5c');
      dot(g, 0, 0, 52, '#0e1538');
      dot(g, 6, 4, 27, c);
      g.strokeStyle = '#ffe49a';
      g.lineWidth = 7;
      g.beginPath();
      g.ellipse(6, 4, 46, 13, -0.4, 0, TAU);
      g.stroke();
      drawStar(g, -24, -24, 9, 4, '#fff');
      drawStar(g, 30, -30, 6, 3, '#fff');
      g.restore();
    }
  });
/** plain padding, for sleeves and legs */
export const suitPad = () =>
  tile('suitPad', 256, (g, s) => {
    g.fillStyle = '#eceef7';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const w = s / 4;
        const grd = g.createRadialGradient((x + 0.5) * w, (y + 0.42) * w, 2, (x + 0.5) * w, (y + 0.5) * w, w * 0.7);
        grd.addColorStop(0, '#ffffff');
        grd.addColorStop(0.65, '#e3e6f2');
        grd.addColorStop(1, '#a3a9c9');
        g.fillStyle = grd;
        g.fillRect(x * w, y * w, w, w);
      }
  });

/** the little screen on the chest: a heartbeat, bars and buttons of light */
export const chestScreen = () =>
  make('chestScreen', 256, (g, s) => {
    g.fillStyle = '#04122b';
    g.fillRect(0, 0, s, s);
    g.shadowColor = '#4fe3ff';
    g.shadowBlur = 10;
    g.strokeStyle = 'rgba(79,227,255,0.22)';
    g.lineWidth = 1.5;
    for (let i = 16; i < s; i += 24) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, s);
      g.moveTo(0, i);
      g.lineTo(s, i);
      g.stroke();
    }
    line(g, [[0, 120], [60, 120], [76, 98], [92, 120], [108, 120], [122, 40], [140, 190], [154, 120], [180, 120], [196, 104], [210, 120], [256, 120]], 9, '#7ff5ff');
    for (let i = 0; i < 7; i++) {
      g.fillStyle = i > 4 ? '#ff9a3c' : '#4fe3a0';
      g.fillRect(20 + i * 32, 236 - 14 - i * 3, 20, 14 + i * 3);
    }
  });

export const orbitFloor = () =>
  make('orbitFloor', 1024, (g, s) => {
    g.translate(s / 2, s / 2);
    g.shadowColor = '#5fc8ff';
    g.shadowBlur = 18;
    ring(g, s * 0.46, 7, '#7fd4ff');
    ring(g, s * 0.36, 3, 'rgba(120,205,255,0.75)');
    ring(g, s * 0.25, 5, '#7fd4ff');
    for (let i = 0; i < 72; i++) {
      g.save();
      g.rotate((i / 72) * TAU);
      line(g, [[0, -s * 0.46], [0, -s * (i % 6 ? 0.445 : 0.42)]], i % 6 ? 3 : 7, '#a9e4ff');
      g.restore();
    }
    // the planets, each on its own path
    const r = dice(3);
    [['#ff9a3c', 0.25, 26], ['#7fd6ff', 0.36, 20], ['#ff7fb8', 0.36, 14], ['#ffe07a', 0.46, 30], ['#a58bff', 0.46, 18], ['#6ff0b4', 0.25, 13]].forEach(([c, q, d]) => {
      const a = r() * TAU;
      g.shadowColor = c as string;
      dot(g, Math.cos(a) * s * (q as number), Math.sin(a) * s * (q as number), d as number, c as string);
      dot(g, Math.cos(a) * s * (q as number) - (d as number) * 0.3, Math.sin(a) * s * (q as number) - (d as number) * 0.3, (d as number) * 0.3, 'rgba(255,255,255,0.8)');
    });
    g.shadowColor = '#fff';
    for (let i = 0; i < 90; i++) {
      const a = r() * TAU;
      const d = s * (0.17 + r() * 0.3);
      if (i % 6) dot(g, Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 2.6);
      else drawStar(g, Math.cos(a) * d, Math.sin(a) * d, 11, 3, '#fff', 4);
    }
  });
export const starDot = () =>
  make('starDot', 64, (g) => {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(0.35, 'rgba(255,255,255,0.25)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    drawStar(g, 32, 32, 31, 4.5, '#fff', 4);
  });

/* ---------------- the sea ---------------- */

/** scales that overlap like roof tiles; the material gives them their shimmer */
export const fishScales = (key: string, c: [string, string, string]) =>
  tile('scales-' + key, 512, (g, s) => {
    g.fillStyle = c[2];
    g.fillRect(0, 0, s, s);
    const w = s / 8;
    const h = s / 16;
    for (let row = 17; row >= -2; row--)
      for (let i = -1; i <= 8; i++) {
        const x = (i + (((row % 2) + 2) % 2 ? 0.5 : 0) + 0.5) * w;
        const y = row * h;
        g.save();
        g.translate(x, y);
        g.beginPath();
        g.moveTo(-w * 0.52, -h * 0.6);
        g.bezierCurveTo(-w * 0.56, h * 0.75, -w * 0.2, h * 1.5, 0, h * 1.72);
        g.bezierCurveTo(w * 0.2, h * 1.5, w * 0.56, h * 0.75, w * 0.52, -h * 0.6);
        g.closePath();
        const grd = g.createRadialGradient(0, -h * 0.2, 2, 0, h * 0.1, h * 1.9);
        grd.addColorStop(0, c[2]);
        grd.addColorStop(0.45, c[1]);
        grd.addColorStop(0.86, c[0]);
        grd.addColorStop(1, '#ffffff');
        g.fillStyle = grd;
        g.fill();
        g.strokeStyle = 'rgba(0,20,40,0.55)';
        g.lineWidth = 3;
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.35)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(-w * 0.28, h * 0.75);
        g.quadraticCurveTo(-w * 0.12, h * 1.28, 0, h * 1.42);
        g.stroke();
        g.restore();
      }
  });

/** the thin skin of a fin between its ribs: u runs around, v from the root (1) to the edge (0) */
export const finSkin = () =>
  make('finSkin', 1024, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s);
    for (const [k, c] of [[0, '#0b3f7a'], [0.3, '#0f7fa8'], [0.6, '#2fd0c4'], [0.84, '#b58cff'], [1, '#ff9fd6']] as const) grd.addColorStop(k, c);
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    const r = dice(31);
    for (let i = 0; i <= 26; i++) {
      const x = (i / 26) * s;
      const b = g.createLinearGradient(x - 20, 0, x + 20, 0);
      b.addColorStop(0, 'rgba(255,255,255,0)');
      b.addColorStop(0.5, 'rgba(235,255,250,0.55)');
      b.addColorStop(1, 'rgba(0,30,60,0)');
      g.fillStyle = b;
      g.fillRect(x - 20, 0, 40, s);
      // fine veins between the ribs
      for (let k = 0; k < 13; k++) {
        const y = s * (0.12 + 0.07 * k);
        line(g, [[x, y], [x + s / 52, y + 20], [x + s / 26, y + 2]], 1.6, 'rgba(255,255,255,0.2)');
      }
    }
    for (let i = 0; i < 260; i++) {
      const y = s * (0.3 + 0.7 * r());
      dot(g, r() * s, y, 2 + r() * 7 * (y / s), `rgba(230,255,250,${0.12 + 0.3 * r()})`);
    }
  });

export const causticFloor = () =>
  make('causticFloor', 1024, (g, s) => {
    const r = dice(17);
    const N = 64;
    const px = new Float64Array(N);
    const py = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const a = r() * TAU;
      const d = Math.sqrt(r()) * 0.5 * s;
      px[i] = s / 2 + Math.cos(a) * d;
      py[i] = s / 2 + Math.sin(a) * d;
    }
    // light that is broken by waves: bright where two cells meet; drawn small, then smoothly enlarged
    const Q = 4;
    const small = document.createElement('canvas');
    small.width = small.height = s / Q;
    const sg = small.getContext('2d')!;
    const img = sg.createImageData(s / Q, s / Q);
    for (let y = 0; y < s; y += Q)
      for (let x = 0; x < s; x += Q) {
        const q = Math.hypot(x - s / 2, y - s / 2) / (s / 2);
        if (q >= 1) continue; // outside the circle there is no light
        let a = 1e9;
        let b = 1e9;
        const wx = x + Math.sin(y / 60) * 18;
        const wy = y + Math.cos(x / 70) * 18;
        for (let i = 0; i < N; i++) {
          const dx = px[i] - wx;
          const dy = py[i] - wy;
          const d = dx * dx + dy * dy;
          if (d < a) {
            b = a;
            a = d;
          } else if (d < b) b = d;
        }
        const e = Math.sqrt(b) - Math.sqrt(a);
        const fade = Math.max(0, Math.min(1, (1 - q) * 5)) * (0.35 + 0.65 * Math.min(1, q * 1.6));
        const v = (Math.exp(-e / 7) * 0.95 + Math.exp(-e / 34) * 0.4 + 0.14) * fade;
        const k = ((y / Q) * (s / Q) + x / Q) * 4;
        img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
        img.data[k + 3] = Math.min(255, v * 235);
      }
    sg.putImageData(img, 0, 0);
    g.drawImage(small, 0, 0, s, s);
  });
export const bubbleDot = () =>
  make('bubbleDot', 64, (g) => {
    g.translate(32, 32);
    const grd = g.createRadialGradient(-4, -4, 6, 0, 0, 29);
    grd.addColorStop(0, 'rgba(255,255,255,0.05)');
    grd.addColorStop(0.72, 'rgba(255,255,255,0.16)');
    grd.addColorStop(0.92, 'rgba(255,255,255,0.8)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(-32, -32, 64, 64);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    g.ellipse(-11, -12, 7, 4.5, -0.7, 0, TAU);
    g.fill();
    dot(g, 12, 13, 2.6, 'rgba(255,255,255,0.8)');
  });

/* ---------------- sweets ---------------- */

/** a crisp waffle: deep squares with a golden edge */
export const waffle = () =>
  tile('waffle', 512, (g, s) => {
    g.fillStyle = '#e09a45';
    g.fillRect(0, 0, s, s);
    const n = 4;
    const w = s / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const X = x * w;
        const Y = y * w;
        const m = 17;
        g.fillStyle = '#b26a22';
        g.fillRect(X + m, Y + m, w - 2 * m, w - 2 * m);
        const grd = g.createLinearGradient(X, Y, X + w, Y + w);
        grd.addColorStop(0, '#8d4c12');
        grd.addColorStop(0.5, '#c47c30');
        grd.addColorStop(1, '#e8a95a');
        g.fillStyle = grd;
        g.fillRect(X + m + 9, Y + m + 9, w - 2 * m - 12, w - 2 * m - 12);
        // light on the upper edges, shade below
        line(g, [[X + 6, Y + w - 8], [X + 6, Y + 6], [X + w - 8, Y + 6]], 7, 'rgba(255,232,170,0.75)');
        line(g, [[X + m, Y + w - m], [X + m, Y + m], [X + w - m, Y + m]], 8, 'rgba(90,40,5,0.55)');
      }
    speckle(g, s, 5000, 'rgba(255,235,180,0.12)', 'rgba(110,50,5,0.12)', 3);
  });

/** the slanting stripes of a candy cane */
export const candyStripes = (key: string, a: string, b: string, c: string) =>
  tile('stripes-' + key, 256, (g, s) => {
    g.fillStyle = a;
    g.fillRect(0, 0, s, s);
    for (let i = -2; i < 4; i++) {
      const x = i * (s / 2);
      const band = (from: number, w: number, col: string) => {
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(x + from, 0);
        g.lineTo(x + from + w, 0);
        g.lineTo(x + from + w + s / 2, s);
        g.lineTo(x + from + s / 2, s);
        g.fill();
      };
      band(0, 58, b);
      band(76, 9, c);
      band(100, 9, c);
      band(6, 8, 'rgba(255,255,255,0.35)');
    }
  });

/** a lollipop: a spiral in five colours */
export const lollySwirl = () =>
  make('lollySwirl', 512, (g, s) => {
    g.translate(s / 2, s / 2);
    const cols = ['#ff5f9f', '#fff6f0', '#ffd34f', '#fff6f0', '#5fd6ff', '#fff6f0', '#b48cff', '#fff6f0'];
    const N = cols.length;
    for (let i = 0; i < N; i++) {
      g.fillStyle = cols[i];
      g.beginPath();
      for (let k = 0; k <= 60; k++) {
        const q = k / 60;
        const a = (i / N) * TAU + q * 5.2;
        g.lineTo(Math.cos(a) * q * s * 0.52, Math.sin(a) * q * s * 0.52);
      }
      for (let k = 60; k >= 0; k--) {
        const q = k / 60;
        const a = ((i + 1.04) / N) * TAU + q * 5.2;
        g.lineTo(Math.cos(a) * q * s * 0.52, Math.sin(a) * q * s * 0.52);
      }
      g.fill();
    }
    const grd = g.createRadialGradient(-s * 0.12, -s * 0.16, 10, 0, 0, s * 0.52);
    grd.addColorStop(0, 'rgba(255,255,255,0.5)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0)');
    grd.addColorStop(1, 'rgba(120,20,80,0.4)');
    g.fillStyle = grd;
    g.fillRect(-s / 2, -s / 2, s, s);
  });
export const sprinkleDot = () =>
  make('sprinkleDot', 64, (g) => {
    line(g, [[32, 14], [32, 50]], 19, 'rgba(120,20,80,0.35)');
    line(g, [[32, 14], [32, 50]], 16, '#fff');
    line(g, [[28, 17], [28, 38]], 4, 'rgba(255,255,255,1)');
  });

/* ---------------- the desert ---------------- */

/** gold and lapis: the bands of the headdress, two in one drawing */
export const nemes = () =>
  tile('nemes', 256, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s / 2);
    for (const [k, c] of [[0, '#b97c1c'], [0.2, '#ffe28a'], [0.55, '#f5bd3c'], [1, '#a86a12']] as const) grd.addColorStop(k, c);
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s / 2);
    const b = g.createLinearGradient(0, s / 2, 0, s);
    for (const [k, c] of [[0, '#0c1f63'], [0.25, '#2f63d8'], [0.6, '#1c43b0'], [1, '#0a184f']] as const) b.addColorStop(k, c);
    g.fillStyle = b;
    g.fillRect(0, s / 2, s, s / 2);
    const r = dice(8);
    for (let i = 0; i < 60; i++) dot(g, r() * s, s / 2 + 8 + r() * (s / 2 - 16), 0.8 + r() * 1.8, 'rgba(255,220,130,0.8)');
    for (let x = 0; x < s; x += 8) {
      g.fillStyle = 'rgba(90,40,0,0.16)';
      g.fillRect(x, 0, 2.5, s / 2);
    }
  });
/** fine linen in narrow pleats with a golden hem */
export const linen = () =>
  tile('linen', 256, (g, s) => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const grd = g.createLinearGradient((i * s) / n, 0, ((i + 1) * s) / n, 0);
      for (const [k, c] of [[0, '#b59d78'], [0.14, '#fffaf0'], [0.6, '#f6ead3'], [1, '#d3bd97']] as const) grd.addColorStop(k, c);
      g.fillStyle = grd;
      g.fillRect((i * s) / n, 0, s / n, s);
    }
    for (let y = 0; y < s; y += 4) {
      g.fillStyle = 'rgba(120,90,50,0.06)';
      g.fillRect(0, y, s, 1.6);
    }
  });

/** little signs that tell the story of a very important cat */
function glyph(g: G, i: number) {
  g.lineWidth = 5;
  g.lineCap = g.lineJoin = 'round';
  const P = (d: string, fill = false) => {
    const p = new Path2D(d);
    if (fill) g.fill(p);
    else g.stroke(p);
  };
  switch (i % 8) {
    case 0: // a sitting cat
      P('M-6 18 L-6 0 Q-14 -6 -12 -20 L-7 -14 L1 -14 L6 -20 Q8 -6 0 -2 Q14 4 12 18 Z', true);
      P('M12 16 Q22 14 18 2');
      break;
    case 1: // ankh
      P('M0 -2 L0 20 M-12 0 L12 0 M0 -2 C-14 -10 -8 -24 0 -24 C8 -24 14 -10 0 -2');
      break;
    case 2: // water
      for (const y of [-10, 0, 10]) P(`M-18 ${y} l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5`);
      break;
    case 3: // eye
      P('M-18 -4 Q0 -18 18 -4 Q0 8 -18 -4 M-2 3 L-6 18 M4 3 Q10 14 20 12');
      dot(g, 0, -5, 5);
      break;
    case 4: // fish
      P('M-16 0 Q0 -14 14 0 Q0 14 -16 0 M14 0 L22 -9 L22 9 Z', true);
      break;
    case 5: // sun
      dot(g, 0, 0, 8);
      for (let k = 0; k < 8; k++) line(g, [[Math.cos(k * 0.785) * 13, Math.sin(k * 0.785) * 13], [Math.cos(k * 0.785) * 20, Math.sin(k * 0.785) * 20]], 5, '#fff');
      break;
    case 6: // paw
      for (const [x, y, r] of [[0, 8, 10], [-14, -5, 5], [-5, -14, 5], [6, -14, 5], [14, -5, 5]]) dot(g, x, y, r);
      break;
    default: // feather
      P('M-4 20 Q-12 -10 4 -22 Q14 -10 4 14 Z M0 16 L4 -14');
  }
}
export const sunFloor = () =>
  make('sunFloor', 1024, (g, s) => {
    g.translate(s / 2, s / 2);
    g.shadowColor = '#fff';
    g.shadowBlur = 12;
    g.fillStyle = g.strokeStyle = '#fff';
    for (const [q, w] of [[0.485, 9], [0.455, 4], [0.36, 4], [0.34, 8]] as const) ring(g, s * q, w);
    const N = 24;
    for (let i = 0; i < N; i++) {
      g.save();
      g.rotate((i / N) * TAU);
      g.translate(0, -s * 0.407);
      g.scale(1.35, 1.35);
      glyph(g, i * 5);
      g.restore();
    }
    for (let i = 0; i < 32; i++) {
      g.save();
      g.rotate((i / 32) * TAU);
      g.globalAlpha = i % 2 ? 0.55 : 0.95;
      g.beginPath();
      g.moveTo(-14, -s * 0.2);
      g.lineTo(0, -s * (i % 2 ? 0.29 : 0.325));
      g.lineTo(14, -s * 0.2);
      g.fill();
      g.restore();
    }
    ring(g, s * 0.185, 6);
  });
/** the golden front panel with signs from top to bottom */
export const cartouche = () =>
  make('cartouche', 512, (g, s) => {
    const grd = g.createLinearGradient(0, 0, s, 0);
    for (const [k, c] of [[0, '#b8791a'], [0.3, '#ffdf82'], [0.7, '#f3ba3a'], [1, '#a96c14']] as const) grd.addColorStop(k, c);
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    for (const [x, c] of [[0.07, '#1c43b0'], [0.93, '#1c43b0'], [0.15, '#c8371f'], [0.85, '#c8371f'], [0.22, '#16a59a'], [0.78, '#16a59a']] as const) {
      g.fillStyle = c;
      g.fillRect(x * s - 16, 0, 32, s);
      for (let y = 0; y < s; y += 32) {
        g.fillStyle = 'rgba(255,226,140,0.95)';
        g.fillRect(x * s - 16, y, 32, 5);
      }
    }
    for (let i = 0; i < 6; i++) {
      g.save();
      g.translate(s / 2, 46 + i * 84);
      g.scale(1.75, 1.45);
      g.fillStyle = g.strokeStyle = '#5a2f04';
      glyph(g, i * 3 + 1);
      g.restore();
    }
  });
export const sparkDot = () =>
  make('sparkDot', 64, (g) => {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.25, 'rgba(255,255,255,0.8)');
    grd.addColorStop(0.6, 'rgba(255,255,255,0.18)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  });

/* ---------------- the high seas ---------------- */

/** a curl of gold thread with leaves */
function scroll(g: G, r: number, c: string, w: number) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = 'round';
  for (const m of [1, -1]) {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(r * 0.5 * m, -r * 0.7, r * 1.2 * m, -r * 0.5, r * 0.95 * m, r * 0.05);
    g.bezierCurveTo(r * 0.8 * m, r * 0.35, r * 0.45 * m, r * 0.15, r * 0.62 * m, -r * 0.08);
    g.stroke();
    g.fillStyle = c;
    for (const [x, y, a] of [[0.42, -0.55, -0.6], [0.82, -0.52, 0.2], [1.02, -0.2, 1.1]]) {
      g.beginPath();
      g.ellipse(x * r * m, y * r, r * 0.17, r * 0.07, a * m, 0, TAU);
      g.fill();
    }
  }
}
function anchor(g: G, r: number, c: string) {
  g.strokeStyle = c;
  g.lineWidth = r * 0.17;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.arc(0, -r * 0.82, r * 0.18, 0, TAU);
  g.moveTo(0, -r * 0.62);
  g.lineTo(0, r * 0.85);
  g.moveTo(-r * 0.4, -r * 0.36);
  g.lineTo(r * 0.4, -r * 0.36);
  g.moveTo(-r * 0.78, r * 0.18);
  g.quadraticCurveTo(-r * 0.62, r * 0.84, 0, r * 0.86);
  g.quadraticCurveTo(r * 0.62, r * 0.84, r * 0.78, r * 0.18);
  g.stroke();
  for (const m of [1, -1]) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(r * 0.78 * m, -r * 0.04);
    g.lineTo(r * 1.0 * m, r * 0.36);
    g.lineTo(r * 0.54 * m, r * 0.32);
    g.fill();
  }
}
/** oxblood brocade with anchors and curls in gold thread */
export const captainVelvet = () =>
  tile('captainVelvet', 512, (g, s) => {
    g.fillStyle = '#6d0f22';
    g.fillRect(0, 0, s, s);
    speckle(g, s, 9000, 'rgba(255,150,150,0.05)', 'rgba(20,0,10,0.1)');
    // a pattern pressed into the velvet
    for (const [x, y] of [[0, 0], [256, 256]])
      around(g, s, x, y, 180, () => {
        g.globalAlpha = 0.35;
        for (let i = 0; i < 8; i++) {
          g.rotate(TAU / 8);
          g.fillStyle = '#4a0716';
          petalPath(g, 118);
          g.fill();
        }
        g.globalAlpha = 1;
      });
    for (const [x, y] of [[128, 118], [384, 374]])
      around(g, s, x, y, 90, () => {
        g.shadowColor = 'rgba(30,0,8,0.8)';
        g.shadowBlur = 5;
        g.shadowOffsetY = 3;
        anchor(g, 44, '#f0be55');
      });
    for (const [x, y] of [[384, 130], [128, 386]])
      around(g, s, x, y, 90, () => {
        g.shadowColor = 'rgba(30,0,8,0.8)';
        g.shadowBlur = 5;
        g.shadowOffsetY = 3;
        scroll(g, 52, '#e2a942', 6);
        dot(g, 0, 6, 8, '#fff0b8');
      });
  });
/** the broad golden border: rope, waves and paw prints */
export const captainHem = () =>
  tile('captainHem', 256, (g, s) => {
    g.fillStyle = '#e0a63c';
    g.fillRect(0, 0, s, s);
    speckle(g, s, 3000, 'rgba(255,244,190,0.2)', 'rgba(110,50,0,0.16)');
    g.fillStyle = '#5c0c1e';
    g.fillRect(0, 62, s, 132);
    for (const y of [48, 208]) for (let x = 0; x < s; x += 16) line(g, [[x, y - 9], [x + 11, y + 9]], 6, x % 32 ? '#fff0b4' : '#8a5410');
    for (let k = 0; k < 2; k++) {
      const x = 64 + k * 128;
      g.save();
      g.translate(x, 132);
      g.fillStyle = '#ffd77a';
      g.beginPath();
      g.ellipse(0, 14, 24, 19, 0, 0, TAU);
      g.fill();
      for (const [a, b] of [[-28, -8], [-11, -25], [11, -25], [28, -8]]) {
        g.beginPath();
        g.ellipse(a, b, 9, 12, a * 0.012, 0, TAU);
        g.fill();
      }
      g.restore();
      line(g, [[x + 64, 84], [x + 52, 104], [x + 64, 128], [x + 76, 152], [x + 64, 174]], 6, '#ffd77a');
    }
  });
/** a sailor's shirt */
export const sailorStripes = () =>
  tile('sailorStripes', 256, (g, s) => {
    g.fillStyle = '#fbf3e2';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 64) {
      g.fillStyle = '#12636b';
      g.fillRect(0, y, s, 27);
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fillRect(0, y + 3, s, 5);
    }
    speckle(g, s, 5000, 'rgba(255,255,255,0.09)', 'rgba(30,20,40,0.07)');
  });
/** oiled wood with a long grain */
export const deckWood = () =>
  tile('deckWood', 256, (g, s) => {
    g.fillStyle = '#8f5228';
    g.fillRect(0, 0, s, s);
    const r = dice(31);
    for (let i = 0; i < 90; i++) {
      const y = r() * s;
      const a = r() * 9;
      line(g, Array.from({ length: 9 }, (_, k): [number, number] => [(k * s) / 8, y + Math.sin((k / 8) * TAU + a) * 5]), 1 + r() * 3, r() < 0.5 ? 'rgba(70,30,8,0.35)' : 'rgba(255,190,110,0.22)');
    }
  });
/** a compass rose for the floor */
export const compassFloor = () =>
  make('compassFloor', 512, (g, s) => {
    g.translate(s / 2, s / 2);
    g.shadowColor = '#ffffff';
    g.shadowBlur = 10;
    ring(g, 236, 5);
    ring(g, 222, 2);
    ring(g, 160, 3);
    for (let i = 0; i < 72; i++) {
      g.save();
      g.rotate((i / 72) * TAU);
      g.fillStyle = '#fff';
      g.fillRect(-1.5, -220, 3, i % 9 ? 10 : 24);
      g.restore();
    }
    for (const [n, R, r, a] of [[8, 150, 34, 0.5], [4, 214, 44, 0.95]] as const)
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate((i / n) * TAU + (n === 8 ? TAU / 16 : 0));
        for (const m of [1, -1]) {
          g.fillStyle = `rgba(255,255,255,${m > 0 ? a : a * 0.35})`;
          g.beginPath();
          g.moveTo(0, -R);
          g.lineTo(r * 0.7 * m, -r * 0.7);
          g.lineTo(0, 0);
          g.fill();
        }
        g.restore();
      }
  });
/** a doubloon that spins through the air */
export const coinDot = () =>
  make('coinDot', 64, (g) => {
    dot(g, 32, 32, 28, '#b86f10');
    dot(g, 32, 31, 25, '#ffd45c');
    g.translate(32, 32);
    ring(g, 19, 2.5, '#d08a1c');
    g.fillStyle = '#d08a1c';
    g.beginPath();
    g.ellipse(0, 5, 8, 6.5, 0, 0, TAU);
    g.fill();
    for (const [x, y] of [[-9, -2], [-3.5, -8], [3.5, -8], [9, -2]]) dot(g, x, y, 3, '#d08a1c');
    dot(g, -9, -11, 5, 'rgba(255,255,255,0.75)');
  });

/* ---------------- the forest at night ---------------- */

/** a wing of moonlit glass: `hind` is the lower one. The root is in the middle of the left edge. */
export const moonWing = (hind: boolean) =>
  make('moonWing' + hind, 1024, (g, s) => {
    g.scale(s, s);
    wingPath(g, hind);
    g.save();
    g.clip();
    const root: [number, number] = hind ? [0.02, 0.12] : [0.02, 0.86];
    const grd = g.createRadialGradient(...root, 0.05, ...root, 1.15);
    for (const [k, c] of hind ? ([[0, '#fff6c0'], [0.16, '#a8ffb0'], [0.4, '#3fc9a8'], [0.66, '#5a55e0'], [0.88, '#3a1f96'], [1, '#1c0f52']] as const) : ([[0, '#fff6c0'], [0.13, '#b4ff9c'], [0.33, '#46d6b8'], [0.55, '#6a6cf5'], [0.76, '#b45cf0'], [0.9, '#5a2ab8'], [1, '#1c0f52']] as const)) grd.addColorStop(k, c);
    g.fillStyle = grd;
    g.fillRect(0, 0, 1, 1);
    // cells between the veins, each with light in its middle
    const fan = hind ? 7 : 8;
    const [a0, a1] = hind ? [-0.1, 1.42] : [-1.42, 0.12];
    const end = (i: number): [number, number] => {
      const a = a0 + ((a1 - a0) * i) / fan;
      return [root[0] + Math.cos(a) * 1.15, root[1] + Math.sin(a) * 1.15];
    };
    const r = dice(hind ? 5 : 9);
    for (let i = 0; i < fan; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / fan;
      for (let k = 0; k < 5; k++) {
        const d = 0.22 + k * 0.155 + (i % 2) * 0.05;
        g.save();
        g.translate(root[0] + Math.cos(a) * d, root[1] + Math.sin(a) * d);
        g.rotate(a);
        const q = g.createRadialGradient(0, 0, 0, 0, 0, 0.09);
        q.addColorStop(0, `rgba(255,255,230,${0.5 - k * 0.06})`);
        q.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = q;
        g.scale(1.1, 0.62);
        g.fillRect(-0.1, -0.1, 0.2, 0.2);
        g.restore();
      }
    }
    // dust of silver
    for (let i = 0; i < 900; i++) {
      const d = 0.25 + r() * 0.95;
      const a = a0 + (a1 - a0) * r();
      dot(g, root[0] + Math.cos(a) * d, root[1] + Math.sin(a) * d, 0.0008 + r() * 0.0022, `rgba(255,255,255,${0.25 + r() * 0.55})`);
    }
    // the veins
    for (const [w, c] of [[0.02, '#170a40'], [0.007, '#8f7cff']] as const) {
      for (let i = 0; i <= fan; i++) {
        const [x, y] = end(i);
        g.strokeStyle = c;
        g.lineWidth = w * (i % 2 ? 0.75 : 1);
        g.beginPath();
        g.moveTo(...root);
        g.quadraticCurveTo(root[0] + (x - root[0]) * 0.5 + (hind ? 0.02 : -0.02), root[1] + (y - root[1]) * 0.4, x, y);
        g.stroke();
      }
      for (const d of [0.34, 0.62]) {
        g.lineWidth = w * 0.6;
        g.beginPath();
        for (let i = 0; i <= fan * 6; i++) {
          const a = a0 + ((a1 - a0) * i) / (fan * 6);
          const q = d + 0.045 * Math.cos((i / 6) * TAU);
          g.lineTo(root[0] + Math.cos(a) * q, root[1] + Math.sin(a) * q);
        }
        g.stroke();
      }
    }
    // the moon on it: a great eye
    const [ex, ey, er] = hind ? [0.5, 0.42, 0.12] : [0.62, 0.36, 0.145];
    for (const [k, c] of [[1.24, '#170a40'], [1.1, '#ffe48a'], [0.96, '#2a1470'], [0.84, '#46e0c8'], [0.6, '#160838']] as const) dot(g, ex, ey, er * k, c);
    g.fillStyle = '#fff8d8';
    g.beginPath();
    g.arc(ex, ey, er * 0.44, 0, TAU);
    g.arc(ex + er * 0.2, ey - er * 0.08, er * 0.36, 0, TAU, true);
    g.fill('evenodd');
    dot(g, ex - er * 0.62, ey - er * 0.66, er * 0.1, '#ffffff');
    g.restore();
    // a dark edge with a row of moons
    wingPath(g, hind);
    g.strokeStyle = '#170a40';
    g.lineWidth = 0.05;
    g.stroke();
    g.strokeStyle = '#a99aff';
    g.lineWidth = 0.007;
    g.stroke();
    wingEdge(hind).forEach(([x, y], i) => {
      dot(g, x, y, i % 2 ? 0.0075 : 0.0125, i % 2 ? '#8ffce0' : '#fff6cf');
    });
  });
const WING = {
  front: [[0.0, 0.88], [0.05, 0.6], [0.22, 0.3], [0.5, 0.06], [0.84, 0.02], [0.985, 0.13], [0.95, 0.34], [0.83, 0.5], [0.84, 0.66], [0.7, 0.8], [0.42, 0.88], [0.16, 0.95], [0.0, 0.9]],
  hind: [[0.0, 0.08], [0.2, 0.03], [0.5, 0.07], [0.78, 0.15], [0.9, 0.32], [0.84, 0.5], [0.68, 0.58], [0.64, 0.74], [0.71, 0.93], [0.6, 0.985], [0.47, 0.84], [0.33, 0.62], [0.14, 0.38], [0.0, 0.14]],
} as const;
/** points along the edge of a wing, from the root and back to it */
export const wingLine = (hind: boolean, n = 90): [number, number][] => new THREE.SplineCurve((hind ? WING.hind : WING.front).map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(n).map((p) => [p.x, p.y]);
function wingPath(g: G, hind: boolean) {
  g.beginPath();
  wingLine(hind).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}
function wingEdge(hind: boolean): [number, number][] {
  const all = wingLine(hind, 64);
  const [mx, my] = hind ? [0.45, 0.4] : [0.5, 0.5];
  return all.slice(9, 56).map(([x, y]) => [x + (mx - x) * 0.055, y + (my - y) * 0.055]);
}

/** leaves that overlap like scales, each with its own veins */
export const leafCloth = (key: string, c: [string, string, string, string]) =>
  tile('leafCloth-' + key, 512, (g, s) => {
    g.fillStyle = c[0];
    g.fillRect(0, 0, s, s);
    const n = 6;
    const w = s / n;
    const r = dice(17);
    for (let y = n * 2 + 1; y >= -1; y--)
      for (let x = -1; x <= n; x++) {
        const k = ((((y % 4) + 4) % 4) * 7 + (((x % n) + n) % n) * 3) % 5;
        g.save();
        g.translate((x + (y % 2 ? 0.5 : 0)) * w + w / 2, (y * w) / 2 - w * 0.1);
        g.rotate((r() - 0.5) * 0.001 + (k - 2) * 0.05);
        const grd = g.createLinearGradient(0, -w * 0.5, 0, w * 0.75);
        grd.addColorStop(0, c[0]);
        grd.addColorStop(0.55, k % 2 ? c[1] : c[2]);
        grd.addColorStop(1, c[3]);
        g.fillStyle = grd;
        g.shadowColor = 'rgba(8,4,40,0.7)';
        g.shadowBlur = 9;
        g.shadowOffsetY = 4;
        g.beginPath();
        g.moveTo(0, -w * 0.62);
        g.bezierCurveTo(w * 0.62, -w * 0.42, w * 0.56, w * 0.34, 0, w * 0.78);
        g.bezierCurveTo(-w * 0.56, w * 0.34, -w * 0.62, -w * 0.42, 0, -w * 0.62);
        g.fill();
        g.shadowColor = 'transparent';
        line(g, [[0, -w * 0.5], [0, w * 0.66]], 2.4, c[3]);
        g.globalAlpha = 0.55;
        for (let i = 0; i < 4; i++) for (const m of [1, -1]) line(g, [[0, w * (0.42 - i * 0.2)], [m * w * 0.26, w * (0.2 - i * 0.2)]], 1.4, c[3]);
        g.restore();
      }
  });
/** a ring of flowers and moonlight around him */
export const fairyRing = () =>
  make('fairyRing', 512, (g, s) => {
    g.translate(s / 2, s / 2);
    const q = g.createRadialGradient(0, 0, 40, 0, 0, 250);
    q.addColorStop(0, 'rgba(255,255,220,0.55)');
    q.addColorStop(0.6, 'rgba(150,255,190,0.28)');
    q.addColorStop(1, 'rgba(120,90,255,0)');
    g.fillStyle = q;
    g.fillRect(-256, -256, 512, 512);
    const r = dice(3);
    for (let i = 0; i < 150; i++) {
      const a = r() * TAU;
      const d = 158 + (r() + r() - 1) * 46;
      g.save();
      g.rotate(a);
      g.translate(d, 0);
      g.rotate(r() * TAU);
      const z = 7 + r() * 10;
      if (i % 3 === 0) drawBlossom(g, z, ['#ffd0f4', '#d8c8ff', '#fffbe0'][i % 9 ? (i % 2) : 2], ['#ff8fdc', '#9f86ff', '#fff0a0'][i % 9 ? (i % 2) : 2]);
      else {
        g.fillStyle = ['#8fe89a', '#4fc48a', '#c8ffa0'][i % 3];
        petalPath(g, z);
        g.fill();
      }
      g.restore();
    }
  });
/** a leaf that whirls down, and a seed of light */
export const leafDot = () =>
  make('leafDot', 64, (g) => {
    g.translate(32, 60);
    g.fillStyle = '#ffffff';
    petalPath(g, 56);
    g.fill();
    line(g, [[0, -4], [0, -46]], 3, 'rgba(60,60,120,0.35)');
  });
