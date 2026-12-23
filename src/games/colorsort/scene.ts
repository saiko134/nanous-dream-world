/**
 * The places where the tubes stand, one per world: painted once behind the
 * game (and again when the screen turns). Calm in the middle, so the colours
 * in the tubes stay the brightest thing on the screen.
 */
import { mulberry32 } from '../../core/util';
import { signPath } from './palette';

export interface SceneRow {
  y: number;
  x0: number;
  x1: number;
}
type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

const down = (c: C, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  return g;
};
const blob = (c: C, x: number, y: number, r: number, color: string, clear: string) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, clear);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
const disc = (c: C, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
const box = (c: C, x: number, y: number, w: number, h: number, r: number, color: string | CanvasGradient) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const cloud = (c: C, x: number, y: number, s: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  for (const [dx, dy, r] of [[-1.1, 0.1, 0.5], [-0.45, -0.25, 0.68], [0.4, -0.15, 0.6], [1, 0.14, 0.46]]) {
    c.moveTo(x + (dx + r) * s, y + dy * s);
    c.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
  }
  c.rect(x - 1.1 * s, y + 0.1 * s, 2.1 * s, 0.5 * s);
  c.fill();
};
const star = (c: C, x: number, y: number, r: number, color: string, turn = 0) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  signPath(c, 'star', r);
  c.fillStyle = color;
  c.fill();
  c.restore();
};

/** a wooden, metal or sugar plank with a shadow on the wall */
function plank(c: C, r: SceneRow, w: number, look: { top: string; a: string; b: string; line: string; edge?: (c: C, x0: number, x1: number, y: number, h: number) => void }) {
  const h = w * 0.24;
  const x0 = r.x0 - w * 0.08;
  const x1 = r.x1 + w * 0.08;
  const g = c.createLinearGradient(0, r.y + h, 0, r.y + h + w * 0.42);
  g.addColorStop(0, 'rgba(50,20,70,.26)');
  g.addColorStop(1, 'rgba(50,20,70,0)');
  c.fillStyle = g;
  c.fillRect(x0 + w * 0.12, r.y + h, x1 - x0 - w * 0.24, w * 0.42);
  look.edge?.(c, x0, x1, r.y, h);
  box(c, x0, r.y - w * 0.08, x1 - x0, h + w * 0.08, w * 0.12, down(c, r.y - w * 0.08, r.y + h, look.top, look.a, look.b));
  c.strokeStyle = look.line;
  c.lineWidth = Math.max(1.2, w * 0.04);
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.fillRect(x0 + w * 0.14, r.y - w * 0.035, x1 - x0 - w * 0.28, Math.max(1, w * 0.035));
}
/** everything stands in a counter at the bottom, where the cat sits */
function counter(c: C, W: number, H: number, y: number, a: string, b: string, line: string) {
  c.fillStyle = down(c, y, H, a, b);
  c.fillRect(0, y, W, H - y);
  c.fillStyle = 'rgba(255,255,255,.5)';
  c.fillRect(0, y, W, 3);
  c.fillStyle = line;
  c.fillRect(0, y - 2, W, 2);
}

function candyShop(c: C, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  c.fillStyle = down(c, 0, H, '#ffe3ee', '#ffd0e2', '#ffc3d8');
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.42)';
  for (let x = -W * 0.02; x < W; x += 52) c.fillRect(x, 0, 26, H);
  blob(c, W / 2, H * 0.3, W * 0.8, 'rgba(255,255,255,.62)', 'rgba(255,255,255,0)');
  // big lollies against the wall
  const lolly = (x: number, y: number, r: number, a: string, b: string, tilt: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    box(c, -r * 0.09, r * 0.8, r * 0.18, r * 2.6, r * 0.08, '#fff');
    disc(c, 0, 0, r, a);
    c.strokeStyle = b;
    c.lineWidth = r * 0.24;
    c.lineCap = 'round';
    c.beginPath();
    for (let t = 0; t < 13; t += 0.25) c.lineTo(Math.cos(t) * r * 0.066 * t, Math.sin(t) * r * 0.066 * t);
    c.stroke();
    c.restore();
  };
  c.globalAlpha = 0.5;
  lolly(W * 0.05, H * 0.36, W * 0.085, '#ff9cc0', '#fff', -0.14);
  lolly(W * 0.95, H * 0.24, W * 0.075, '#a9e6d6', '#fff', 0.16);
  lolly(W * 0.96, H * 0.62, W * 0.09, '#ffd98a', '#fff', 0.1);
  lolly(W * 0.03, H * 0.7, W * 0.07, '#c7b3ff', '#fff', -0.1);
  c.globalAlpha = 1;
  // the awning
  const n = Math.max(6, Math.round(W / 46));
  const s = W / n;
  const y = 46;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? '#fff' : '#ff86b0';
    c.beginPath();
    c.moveTo(i * s, 0);
    c.lineTo((i + 1) * s, 0);
    c.lineTo((i + 1) * s, y);
    c.arc((i + 0.5) * s, y, s / 2, 0, Math.PI);
    c.closePath();
    c.fill();
  }
  c.fillStyle = down(c, 0, y + s / 2, 'rgba(160,30,90,.2)', 'rgba(160,30,90,0)');
  c.fillRect(0, 0, W, y);
  for (const r of rows)
    plank(c, r, w, {
      top: '#ffffff', a: '#ffe1ec', b: '#f7a9c6', line: 'rgba(168,52,104,.55)',
      // icing runs down over the edge
      edge: (g, x0, x1, ry, h) => {
        const k = w * 0.34;
        const count = Math.round((x1 - x0) / k);
        const d = (x1 - x0) / count;
        g.fillStyle = '#fffaf5';
        g.strokeStyle = 'rgba(168,52,104,.3)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x0, ry + h * 0.6);
        for (let i = 0; i < count; i++) {
          const low = ry + h + w * [0.1, 0.24, 0.06, 0.17][i % 4];
          g.lineTo(x0 + i * d, low - d * 0.35);
          g.arc(x0 + (i + 0.5) * d, low - d * 0.35, d / 2, Math.PI, 0, true);
        }
        g.lineTo(x1, ry + h * 0.6);
        g.closePath();
        g.fill();
        g.stroke();
      },
    });
  counter(c, W, H, floor, '#ff9fc2', '#e8709e', 'rgba(150,40,90,.35)');
  const r = mulberry32(8);
  for (let i = 0; i < W / 16; i++) {
    c.save();
    c.translate(r() * W, floor + 14 + r() * (H - floor - 14));
    c.rotate(r() * 6);
    box(c, -6, -2, 12, 4, 2, ['#fff', '#ffe08a', '#b8f0e2', '#d9c8ff'][i % 4]);
    c.restore();
  }
}

function seaside(c: C, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  const sea = H * 0.56;
  c.fillStyle = down(c, 0, sea, '#8fdcf7', '#c8f1fb', '#fff3d6');
  c.fillRect(0, 0, W, sea + 2);
  blob(c, W * 0.8, H * 0.2, W * 0.5, 'rgba(255,250,214,.95)', 'rgba(255,250,214,0)');
  disc(c, W * 0.8, H * 0.2, W * 0.085, '#fffbe2');
  cloud(c, W * 0.16, H * 0.2, W * 0.07, 'rgba(255,255,255,.85)');
  cloud(c, W * 0.6, H * 0.34, W * 0.055, 'rgba(255,255,255,.7)');
  cloud(c, W * 0.04, H * 0.42, W * 0.05, 'rgba(255,255,255,.6)');
  c.fillStyle = down(c, sea, floor, '#54c8dc', '#8fe4e0', '#c6f3e2');
  c.fillRect(0, sea, W, floor - sea + 2);
  c.strokeStyle = 'rgba(255,255,255,.6)';
  c.lineCap = 'round';
  const r = mulberry32(21);
  for (let i = 0; i < 26; i++) {
    const y = sea + 6 + r() * (floor - sea - 14);
    const x = r() * W;
    c.lineWidth = 1.4 + ((y - sea) / (floor - sea)) * 1.8;
    c.beginPath();
    c.arc(x, y + 8, 12, Math.PI * 1.25, Math.PI * 1.75);
    c.stroke();
  }
  // a little sailing boat
  c.save();
  c.translate(W * 0.13, sea + 3);
  c.fillStyle = '#ff8f7a';
  c.beginPath();
  c.moveTo(-19, 0);
  c.lineTo(19, 0);
  c.quadraticCurveTo(12, 11, -12, 11);
  c.closePath();
  c.fill();
  c.fillStyle = '#fff';
  c.beginPath();
  c.moveTo(-1, -3);
  c.lineTo(-1, -36);
  c.lineTo(-17, -3);
  c.moveTo(3, -3);
  c.lineTo(3, -30);
  c.lineTo(16, -3);
  c.fill();
  c.restore();
  // bunting
  const flags = Math.round(W / 34);
  c.strokeStyle = '#fff';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 14);
  c.quadraticCurveTo(W / 2, 64, W, 14);
  c.stroke();
  for (let i = 0; i < flags; i++) {
    const u = (i + 0.5) / flags;
    const y = 14 + 100 * u * (1 - u);
    c.fillStyle = ['#ff8f7a', '#ffd45c', '#6fd3c4', '#8fb8ff'][i % 4];
    c.beginPath();
    c.moveTo(u * W - 11, y);
    c.lineTo(u * W + 11, y);
    c.lineTo(u * W, y + 21);
    c.fill();
  }
  // the shelves hang on ropes
  const low = rows[rows.length - 1];
  for (const x of [low.x0 + w * 0.07, low.x1 - w * 0.07]) {
    c.strokeStyle = '#c4935c';
    c.lineWidth = Math.max(2.5, w * 0.08);
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, low.y + w * 0.2);
    c.stroke();
    c.strokeStyle = 'rgba(255,240,205,.75)';
    c.lineWidth = Math.max(1, w * 0.03);
    c.setLineDash([3, 4]);
    c.stroke();
    c.setLineDash([]);
  }
  for (const row of rows)
    plank(c, row, w, {
      top: '#fff1d8', a: '#ecc894', b: '#c48f56', line: 'rgba(110,66,28,.6)',
      edge: (g, x0, x1, y, h) => [x0 + w * 0.15, x1 - w * 0.15].forEach((x) => disc(g, x, y + h + w * 0.05, w * 0.1, '#c99a62')),
    });
  // the beach
  c.fillStyle = down(c, floor - 14, H, '#fff0cc', '#f6d79c', '#e9bf7c');
  c.beginPath();
  c.moveTo(0, floor);
  c.bezierCurveTo(W * 0.25, floor - 14, W * 0.55, floor + 10, W, floor - 6);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.fill();
  for (let i = 0; i < W / 3; i++) disc(c, r() * W, floor + 12 + r() * (H - floor), 0.8 + r(), i % 2 ? 'rgba(170,110,50,.35)' : 'rgba(255,255,255,.7)');
  star(c, W * 0.88, floor + 34, 12, '#ff9a7a', 0.3);
  star(c, W * 0.3, floor + 62, 8, '#ffb48f', 0.9);
}

function potionAttic(c: C, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  c.fillStyle = down(c, 0, H, '#4a3578', '#5d4391', '#6f4f9f');
  c.fillRect(0, 0, W, H);
  // old boards
  const r = mulberry32(31);
  for (let x = 0; x < W; x += 58) {
    c.fillStyle = r() > 0.5 ? 'rgba(255,220,255,.045)' : 'rgba(20,0,50,.07)';
    c.fillRect(x, 0, 58, H);
    c.fillStyle = 'rgba(24,8,54,.32)';
    c.fillRect(x, 0, 2, H);
    disc(c, x + 14 + r() * 28, r() * H, 3.2, 'rgba(24,8,54,.25)');
  }
  // the round window with the moon
  const mx = W * 0.5;
  const my = H * 0.27;
  const mr = Math.min(W * 0.32, H * 0.17);
  blob(c, mx, my, mr * 2.3, 'rgba(190,200,255,.5)', 'rgba(190,200,255,0)');
  c.save();
  c.beginPath();
  c.arc(mx, my, mr, 0, TAU);
  c.clip();
  c.fillStyle = down(c, my - mr, my + mr, '#27348a', '#6a77d6', '#c3b0f2');
  c.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  disc(c, mx + mr * 0.36, my - mr * 0.3, mr * 0.34, '#fff6cf');
  disc(c, mx + mr * 0.22, my - mr * 0.38, mr * 0.28, '#4353b2');
  for (let i = 0; i < 16; i++) disc(c, mx + (r() - 0.5) * mr * 2, my + (r() - 0.6) * mr * 1.7, 0.9 + r() * 1.2, '#fff');
  cloud(c, mx - mr * 0.4, my + mr * 0.62, mr * 0.34, 'rgba(255,255,255,.4)');
  c.restore();
  c.strokeStyle = '#8a5a3c';
  c.lineWidth = 9;
  c.beginPath();
  c.arc(mx, my, mr, 0, TAU);
  c.moveTo(mx - mr, my);
  c.lineTo(mx + mr, my);
  c.moveTo(mx, my - mr);
  c.lineTo(mx, my + mr);
  c.stroke();
  c.strokeStyle = 'rgba(255,214,160,.35)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(mx, my, mr + 3, 0, TAU);
  c.stroke();
  // herbs from the beam
  c.fillStyle = down(c, 0, 26, '#6b4230', '#8a583d');
  c.fillRect(0, 0, W, 24);
  [0.08, 0.2, 0.82, 0.93].forEach((u, i) => {
    const x = u * W;
    c.strokeStyle = '#d9b48a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, 22);
    c.lineTo(x, 48);
    c.stroke();
    for (let k = 0; k < 9; k++) {
      c.save();
      c.translate(x, 48);
      c.rotate((k - 4) * 0.17);
      c.fillStyle = [['#7fc69a', '#5ea67e'], ['#c79bff', '#9d74dc'], ['#ffb3cf', '#dd86ae'], ['#a9d07a', '#83ad58']][i][k % 2];
      c.beginPath();
      c.ellipse(0, 22, 4, 17, 0, 0, TAU);
      c.fill();
      c.restore();
    }
  });
  // warm lights
  blob(c, W * 0.06, floor - 34, W * 0.42, 'rgba(255,190,96,.55)', 'rgba(255,190,96,0)');
  blob(c, W * 0.95, floor - 28, W * 0.38, 'rgba(255,190,96,.45)', 'rgba(255,190,96,0)');
  for (const row of rows)
    plank(c, row, w, {
      top: '#d59a68', a: '#a86a42', b: '#74432a', line: 'rgba(42,16,28,.8)',
      edge: (g, x0, x1, y, h) => {
        g.strokeStyle = '#d8b15a';
        g.lineWidth = Math.max(2, w * 0.08);
        for (const [x, s] of [[x0 + w * 0.3, 1], [x1 - w * 0.3, -1]] as const) {
          g.beginPath();
          g.moveTo(x, y + h);
          g.quadraticCurveTo(x + s * w * 0.04, y + h + w * 0.4, x - s * w * 0.2, y + h + w * 0.44);
          g.stroke();
        }
      },
    });
  counter(c, W, H, floor, '#a4663f', '#643822', 'rgba(30,10,20,.7)');
  // candles and a pile of books
  const candle = (x: number, h: number) => {
    box(c, x - 6, floor - h, 12, h + 2, 4, '#fff3dc');
    c.fillStyle = '#ffd35c';
    c.beginPath();
    c.ellipse(x, floor - h - 9, 4, 9, 0, 0, TAU);
    c.fill();
    disc(c, x, floor - h - 6, 2.4, '#fff');
  };
  candle(W * 0.055, 34);
  candle(W * 0.115, 20);
  [['#c2577e', 44], ['#4f9a94', 38], ['#d9a441', 42]].forEach(([k, b], i) => box(c, W - 10 - Number(b), floor - 11 * (i + 1), Number(b), 10.5, 2.5, String(k)));
}

function starLab(c: C, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  c.fillStyle = down(c, 0, H, '#141a4e', '#2b3186', '#5b4bb0');
  c.fillRect(0, 0, W, H);
  blob(c, W * 0.15, H * 0.2, W * 0.75, 'rgba(255,120,200,.3)', 'rgba(255,120,200,0)');
  blob(c, W * 0.95, H * 0.5, W * 0.7, 'rgba(90,210,255,.28)', 'rgba(90,210,255,0)');
  const r = mulberry32(77);
  for (let i = 0; i < 90; i++) {
    c.globalAlpha = 0.35 + r() * 0.6;
    disc(c, r() * W, r() * floor, 0.6 + r() * 1.3, i % 6 ? '#fff' : '#ffe9a8');
  }
  c.globalAlpha = 1;
  // a cat among the stars
  const cat: [number, number][] = [[0, 0.3], [0.06, 0], [0.24, 0.17], [0.56, 0.17], [0.74, 0], [0.8, 0.3], [0.7, 0.62], [0.4, 0.76], [0.1, 0.62], [0, 0.3]];
  const cx = W * 0.09;
  const cy = H * 0.13;
  const cs = Math.min(W * 0.32, H * 0.17);
  c.strokeStyle = 'rgba(190,210,255,.42)';
  c.lineWidth = 1.4;
  c.beginPath();
  for (const [x, y] of cat) c.lineTo(cx + x * cs, cy + y * cs);
  c.stroke();
  for (const [x, y] of cat) star(c, cx + x * cs, cy + y * cs, 4.2, '#fff6cf');
  // a planet with a ring
  const px = W * 0.86;
  const py = H * 0.17;
  const pr = W * 0.085;
  c.save();
  c.translate(px, py);
  c.rotate(-0.38);
  c.strokeStyle = '#ffe0a0';
  c.lineWidth = pr * 0.2;
  c.beginPath();
  c.ellipse(0, 0, pr * 1.75, pr * 0.46, 0, Math.PI, TAU);
  c.stroke();
  disc(c, 0, 0, pr, '#ff9fb8');
  c.fillStyle = 'rgba(255,255,255,.3)';
  c.fillRect(-pr * 0.93, -pr * 0.34, pr * 1.86, pr * 0.2);
  c.fillStyle = 'rgba(180,50,120,.24)';
  c.fillRect(-pr * 0.95, pr * 0.12, pr * 1.9, pr * 0.26);
  c.beginPath();
  c.ellipse(0, 0, pr * 1.75, pr * 0.46, 0, 0, Math.PI);
  c.stroke();
  c.restore();
  // the ribs of the glass dome
  c.strokeStyle = 'rgba(200,220,255,.2)';
  c.lineWidth = 5;
  for (const u of [0.5, 0.9]) {
    c.beginPath();
    c.ellipse(W / 2, floor, W * u, floor * 0.99, 0, Math.PI, TAU);
    c.stroke();
  }
  for (const row of rows)
    plank(c, row, w, {
      top: '#ffffff', a: '#ccd6fb', b: '#8390d6', line: 'rgba(24,26,86,.75)',
      edge: (g, x0, x1, y, h) => {
        // a glowing tube of light underneath
        blobLine(g, x0 + w * 0.2, x1 - w * 0.2, y + h + w * 0.05, w * 0.3);
        box(g, x0 + w * 0.2, y + h - w * 0.02, x1 - x0 - w * 0.4, w * 0.1, w * 0.05, '#8ff4ff');
      },
    });
  counter(c, W, H, floor, '#c7d2fb', '#7381cd', 'rgba(24,26,86,.7)');
  // buttons and dials
  const cols = ['#ff7fa8', '#ffd45c', '#7fe6a0', '#8fd4ff'];
  for (let i = 0; i < 4; i++) {
    disc(c, 24 + i * 20, floor + 20, 7, 'rgba(30,30,90,.35)');
    disc(c, 24 + i * 20, floor + 18, 6.4, cols[i]);
    disc(c, W - 24 - i * 20, floor + 20, 7, 'rgba(30,30,90,.35)');
    disc(c, W - 24 - i * 20, floor + 18, 6.4, cols[3 - i]);
  }
}
function blobLine(c: C, x0: number, x1: number, y: number, r: number) {
  const g = c.createLinearGradient(0, y - r, 0, y + r * 1.6);
  g.addColorStop(0, 'rgba(143,244,255,0)');
  g.addColorStop(0.4, 'rgba(143,244,255,.5)');
  g.addColorStop(1, 'rgba(143,244,255,0)');
  c.fillStyle = g;
  c.fillRect(x0, y - r, x1 - x0, r * 2.6);
}

function rainbowFactory(c: C, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  c.fillStyle = down(c, 0, H, '#c9ecff', '#e6e4ff', '#ffe4f1', '#fff1da');
  c.fillRect(0, 0, W, H);
  // the rainbow it is all about
  const cols = ['#ff9db0', '#ffc48f', '#ffeb9c', '#b9efb4', '#a9ddff', '#cdbcff'];
  const R = Math.max(W * 0.62, floor * 0.5);
  c.globalAlpha = 0.62;
  cols.forEach((k, i) => {
    c.strokeStyle = k;
    c.lineWidth = W * 0.05;
    c.beginPath();
    c.arc(W / 2, H * 0.2 + R * 0.92, R - i * W * 0.048, Math.PI, TAU);
    c.stroke();
  });
  c.globalAlpha = 1;
  // cogs that never stop
  const cog = (x: number, y: number, r: number, k: string, hole: string) => {
    c.save();
    c.translate(x, y);
    c.fillStyle = k;
    for (let i = 0; i < 10; i++) {
      c.rotate(TAU / 10);
      c.beginPath();
      c.roundRect(-r * 0.15, -r * 1.22, r * 0.3, r * 0.44, r * 0.08);
      c.fill();
    }
    disc(c, 0, 0, r, k);
    disc(c, 0, 0, r * 0.62, hole);
    disc(c, 0, 0, r * 0.24, k);
    for (let i = 0; i < 5; i++) {
      c.rotate(TAU / 5);
      c.fillStyle = k;
      c.fillRect(-r * 0.07, 0, r * 0.14, r * 0.7);
    }
    c.restore();
  };
  c.globalAlpha = 0.72;
  cog(W * 0.02, H * 0.3, W * 0.11, '#ffc3d6', '#fff');
  cog(W * 0.15, H * 0.4, W * 0.065, '#bfd9ff', '#fff');
  cog(W * 0.99, H * 0.5, W * 0.12, '#cbbcff', '#fff');
  cog(W * 0.02, H * 0.7, W * 0.08, '#ffe0a0', '#fff');
  c.globalAlpha = 1;
  cloud(c, W * 0.14, H * 0.2, W * 0.07, 'rgba(255,255,255,.95)');
  cloud(c, W * 0.88, H * 0.24, W * 0.075, 'rgba(255,255,255,.95)');
  // pipes along the ceiling
  cols.forEach((k, i) => {
    const y = 8 + i * 8.5;
    c.fillStyle = k;
    c.fillRect(0, y, W, 7.5);
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.fillRect(0, y + 1.2, W, 2);
  });
  for (const x of [W * 0.18, W * 0.5, W * 0.82]) box(c, x - 9, 3, 18, 62, 5, down(c, 3, 65, '#ffffff', '#d3cdf0'));
  for (const row of rows)
    plank(c, row, w, {
      top: '#ffffff', a: '#e4dcff', b: '#ab9ae2', line: 'rgba(76,52,140,.65)',
      edge: (g, x0, x1, y, h) => {
        // the wheels of the conveyor belt
        const n = Math.round((x1 - x0) / (w * 0.75));
        for (let i = 0; i < n; i++) {
          const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
          disc(g, x, y + h + w * 0.06, w * 0.13, 'rgba(76,52,140,.65)');
          disc(g, x, y + h + w * 0.06, w * 0.095, cols[i % 6]);
        }
      },
    });
  counter(c, W, H, floor, '#d9ceff', '#a392e0', 'rgba(76,52,140,.5)');
  const s = 22;
  c.save();
  c.beginPath();
  c.rect(0, floor + 6, W, 12);
  c.clip();
  for (let x = -s; x < W + s; x += s * 2) {
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.beginPath();
    c.moveTo(x, floor + 18);
    c.lineTo(x + s, floor + 18);
    c.lineTo(x + s + 10, floor + 6);
    c.lineTo(x + 10, floor + 6);
    c.fill();
  }
  c.restore();
}

const SCENES = [candyShop, seaside, potionAttic, starLab, rainbowFactory];

/** `floor` is where the counter begins, w the width of a tube */
export function paintScene(c: C, world: number, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  c.save();
  SCENES[world](c, W, H, rows, w, floor);
  c.restore();
}
