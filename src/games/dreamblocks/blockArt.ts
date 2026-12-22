/**
 * Dream Blocks art: puffy, stitched quilt blocks, each colour with its own
 * embroidered figure, plus the little sprites for sparkles, fish and the paw.
 * Everything is drawn once per size and then stamped.
 */
export interface BlockColor {
  name: string;
  base: string;
  light: string;
  dark: string;
  icon: 'heart' | 'sun' | 'star' | 'clover' | 'cloud' | 'moon' | 'paw';
}

/** Seven colours that never get mixed up (each also has its own figure). */
export const BLOCK_COLORS: BlockColor[] = [
  { name: 'Berry', base: '#f8385c', light: '#ff93a4', dark: '#a80f38', icon: 'heart' },
  { name: 'Apricot', base: '#ff8a1e', light: '#ffc27a', dark: '#b85200', icon: 'sun' },
  { name: 'Honey', base: '#ffd21f', light: '#fff2a1', dark: '#c48a00', icon: 'star' },
  { name: 'Clover', base: '#22c474', light: '#93f0bf', dark: '#0b7a4c', icon: 'clover' },
  { name: 'Sky', base: '#2f9dff', light: '#a3d8ff', dark: '#0e5cb8', icon: 'cloud' },
  { name: 'Violet', base: '#8a4dff', light: '#c9adff', dark: '#4f1fb8', icon: 'moon' },
  { name: 'Candy', base: '#ff78cd', light: '#ffc8ea', dark: '#c4358f', icon: 'paw' },
];

const cache = new Map<string, HTMLCanvasElement>();

function sprite(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w));
  cv.height = Math.max(1, Math.ceil(h));
  draw(cv.getContext('2d')!);
  cache.set(key, cv);
  return cv;
}

export function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** An embroidered figure, drawn in a unit square around (0,0) with half-size 1. */
function figure(c: CanvasRenderingContext2D, icon: BlockColor['icon']) {
  c.beginPath();
  switch (icon) {
    case 'heart':
      c.moveTo(0, 0.86);
      c.bezierCurveTo(-1.15, 0.1, -1.0, -0.82, -0.46, -0.82);
      c.bezierCurveTo(-0.16, -0.82, 0, -0.6, 0, -0.42);
      c.bezierCurveTo(0, -0.6, 0.16, -0.82, 0.46, -0.82);
      c.bezierCurveTo(1.0, -0.82, 1.15, 0.1, 0, 0.86);
      break;
    case 'sun':
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 ? 0.62 : 0.96;
        if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      break;
    case 'star':
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 ? 0.46 : 1;
        if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r + 0.06);
        else c.moveTo(Math.cos(a) * r, Math.sin(a) * r + 0.06);
      }
      break;
    case 'clover':
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        c.moveTo(Math.cos(a) * 0.5 + 0.44, Math.sin(a) * 0.5);
        c.arc(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.44, 0, Math.PI * 2);
      }
      break;
    case 'cloud':
      c.moveTo(-0.6, 0.56);
      c.arc(-0.56, 0.18, 0.38, Math.PI * 0.55, Math.PI * 1.45);
      c.arc(-0.14, -0.2, 0.46, Math.PI * 1.0, Math.PI * 1.85);
      c.arc(0.46, 0.1, 0.44, Math.PI * 1.35, Math.PI * 0.5);
      c.closePath();
      break;
    case 'moon':
      c.arc(0, 0, 0.92, -0.42 * Math.PI, 0.42 * Math.PI, true);
      c.arc(0.42, 0, 0.72, 0.56 * Math.PI, 1.44 * Math.PI, false);
      c.closePath();
      break;
    case 'paw':
      c.ellipse(0, 0.38, 0.52, 0.42, 0, 0, Math.PI * 2);
      for (const [x, y] of [
        [-0.68, -0.1],
        [-0.26, -0.52],
        [0.26, -0.52],
        [0.68, -0.1],
      ]) {
        c.moveTo(x + 0.21, y);
        c.ellipse(x, y, 0.21, 0.27, 0, 0, Math.PI * 2);
      }
      break;
  }
}

export type BlockMood = 'awake' | 'asleep';

/** One quilt block, `px` device pixels wide. */
export function blockSprite(color: number, px: number, mood: BlockMood = 'awake'): HTMLCanvasElement {
  const s = Math.round(px);
  return sprite(`b${color}:${s}:${mood}`, s, s, (c) => {
    const k = BLOCK_COLORS[color];
    const sleep = mood === 'asleep';
    const base = sleep ? '#8f86b8' : k.base;
    const light = sleep ? '#c3bce0' : k.light;
    const dark = sleep ? '#5a517f' : k.dark;
    const m = s * 0.03;
    const w = s - m * 2;
    const lip = s * 0.1;
    const r = s * 0.25;
    // the thick bottom edge
    roundRect(c, m, m + lip * 0.55, w, w - lip * 0.55, r);
    c.fillStyle = dark;
    c.fill();
    // the puffy face
    const fh = w - lip;
    roundRect(c, m, m, w, fh, r);
    const g = c.createLinearGradient(0, m, 0, m + fh);
    g.addColorStop(0, light);
    g.addColorStop(0.34, base);
    g.addColorStop(1, base);
    c.fillStyle = g;
    c.fill();
    c.save();
    c.clip();
    // soft light from above, soft shade below: a pillow, not a tile
    const hi = c.createRadialGradient(s * 0.34, s * 0.2, 0, s * 0.4, s * 0.34, s * 0.62);
    hi.addColorStop(0, 'rgba(255,255,255,0.6)');
    hi.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    hi.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = hi;
    c.fillRect(0, 0, s, s);
    const lo = c.createRadialGradient(s * 0.5, s * 0.36, s * 0.3, s * 0.5, s * 0.46, s * 0.72);
    lo.addColorStop(0, 'rgba(0,0,0,0)');
    lo.addColorStop(1, dark);
    c.globalAlpha = 0.55;
    c.fillStyle = lo;
    c.fillRect(0, 0, s, s);
    c.globalAlpha = 1;
    // bright rim
    roundRect(c, m + s * 0.018, m + s * 0.018, w - s * 0.036, fh - s * 0.036, r * 0.92);
    c.lineWidth = s * 0.032;
    const rim = c.createLinearGradient(0, m, 0, m + fh);
    rim.addColorStop(0, 'rgba(255,255,255,0.85)');
    rim.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    rim.addColorStop(1, 'rgba(255,255,255,0.22)');
    c.strokeStyle = rim;
    c.stroke();
    // the stitched seam
    if (s > 26) {
      roundRect(c, m + s * 0.115, m + s * 0.105, w - s * 0.23, fh - s * 0.21, r * 0.62);
      c.lineWidth = Math.max(1, s * 0.026);
      c.lineCap = 'round';
      c.setLineDash([s * 0.062, s * 0.062]);
      c.strokeStyle = 'rgba(255,255,255,0.5)';
      c.stroke();
      c.setLineDash([]);
    }
    c.restore();
    // the figure: pressed in, then embroidered
    const cx = s * 0.5;
    const cy = m + fh * 0.53;
    if (sleep) {
      c.strokeStyle = 'rgba(255,255,255,0.85)';
      c.lineWidth = s * 0.055;
      c.lineCap = 'round';
      for (const dx of [-0.17, 0.17]) {
        c.beginPath();
        c.arc(cx + dx * s, cy - s * 0.02, s * 0.085, Math.PI * 0.12, Math.PI * 0.88);
        c.stroke();
      }
      c.beginPath();
      c.arc(cx, cy + s * 0.1, s * 0.035, 0, Math.PI);
      c.stroke();
      return;
    }
    const f = s * 0.225;
    c.save();
    c.translate(cx, cy + s * 0.022);
    c.scale(f, f);
    figure(c, k.icon);
    c.fillStyle = dark;
    c.globalAlpha = 0.75;
    c.fill();
    c.restore();
    c.save();
    c.translate(cx, cy);
    c.scale(f, f);
    figure(c, k.icon);
    const ig = c.createLinearGradient(0, -1, 0, 1);
    ig.addColorStop(0, '#ffffff');
    ig.addColorStop(1, light);
    c.fillStyle = ig;
    c.fill();
    c.restore();
    // a wet little glint
    c.beginPath();
    c.ellipse(s * 0.27, m + s * 0.15, s * 0.1, s * 0.05, -0.5, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.fill();
  });
}

/** An empty spot in the quilt. */
export function wellCell(px: number, tint: number): HTMLCanvasElement {
  const s = Math.round(px);
  return sprite(`w${s}:${tint}`, s, s, (c) => {
    const m = s * 0.035;
    const w = s - m * 2;
    roundRect(c, m, m, w, w, s * 0.23);
    const g = c.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, tint ? 'rgba(16,10,48,0.62)' : 'rgba(16,10,48,0.5)');
    g.addColorStop(1, tint ? 'rgba(48,34,104,0.5)' : 'rgba(54,40,116,0.42)');
    c.fillStyle = g;
    c.fill();
    c.save();
    c.clip();
    roundRect(c, m - s * 0.02, m - s * 0.02, w + s * 0.04, w + s * 0.04, s * 0.24);
    c.lineWidth = s * 0.07;
    const e = c.createLinearGradient(0, 0, 0, s);
    e.addColorStop(0, 'rgba(6,2,28,0.55)');
    e.addColorStop(0.6, 'rgba(6,2,28,0)');
    e.addColorStop(1, 'rgba(210,190,255,0.28)');
    c.strokeStyle = e;
    c.stroke();
    c.restore();
  });
}

/** The fish treat that rides on some blocks. */
export function fishSprite(px: number): HTMLCanvasElement {
  const s = Math.round(px);
  return sprite(`fish${s}`, s, s, (c) => {
    c.translate(s / 2, s / 2);
    c.rotate(-0.22);
    const u = s * 0.5;
    c.shadowColor = 'rgba(60,20,0,0.55)';
    c.shadowBlur = s * 0.08;
    c.shadowOffsetY = s * 0.03;
    const body = () => {
      c.beginPath();
      c.moveTo(u * 0.78, 0);
      c.quadraticCurveTo(u * 0.3, -u * 0.58, -u * 0.36, -u * 0.08);
      c.lineTo(-u * 0.82, -u * 0.44);
      c.quadraticCurveTo(-u * 0.66, 0, -u * 0.82, u * 0.44);
      c.lineTo(-u * 0.36, u * 0.08);
      c.quadraticCurveTo(u * 0.3, u * 0.58, u * 0.78, 0);
      c.closePath();
    };
    body();
    c.lineJoin = 'round';
    c.lineWidth = s * 0.09;
    c.strokeStyle = '#fff';
    c.stroke();
    c.shadowColor = 'transparent';
    const g = c.createLinearGradient(0, -u * 0.5, 0, u * 0.5);
    g.addColorStop(0, '#d9f6ff');
    g.addColorStop(0.45, '#7fd0f2');
    g.addColorStop(1, '#3a8fc9');
    body();
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(20,70,120,0.55)';
    c.lineWidth = s * 0.025;
    c.beginPath();
    c.arc(u * 0.12, 0, u * 0.26, -0.9, 0.9);
    c.stroke();
    c.beginPath();
    c.arc(u * 0.46, -u * 0.1, u * 0.085, 0, Math.PI * 2);
    c.fillStyle = '#15304e';
    c.fill();
    c.beginPath();
    c.arc(u * 0.485, -u * 0.13, u * 0.03, 0, Math.PI * 2);
    c.fillStyle = '#fff';
    c.fill();
  });
}

/** Four-pointed sparkle in a colour. */
export function starSprite(color: string, px: number): HTMLCanvasElement {
  const s = Math.round(px);
  return sprite(`s${color}:${s}`, s, s, (c) => {
    const h = s / 2;
    const glow = c.createRadialGradient(h, h, 0, h, h, h);
    glow.addColorStop(0, 'rgba(255,255,255,0.95)');
    glow.addColorStop(0.22, color);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = 0.5;
    c.fillStyle = glow;
    c.fillRect(0, 0, s, s);
    c.globalAlpha = 1;
    c.translate(h, h);
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 ? h * 0.2 : h * 0.86;
      if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.moveTo(r, 0);
    }
    c.closePath();
    c.fillStyle = '#fff';
    c.fill();
  });
}

export function dotSprite(color: string, px: number): HTMLCanvasElement {
  const s = Math.round(px);
  return sprite(`d${color}:${s}`, s, s, (c) => {
    const h = s / 2;
    const g = c.createRadialGradient(h * 0.8, h * 0.75, 0, h, h, h);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.35, color);
    g.addColorStop(0.6, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
}

/** The cat's big front paw, reaching in from the right (drawn 2 : 1). */
export function pawSprite(h: number): HTMLCanvasElement {
  const H = Math.round(h);
  const W = Math.round(h * 3.2);
  return sprite(`paw${H}`, W, H, (c) => {
    const fur = c.createLinearGradient(0, 0, 0, H);
    fur.addColorStop(0, '#4a4060');
    fur.addColorStop(0.3, '#262033');
    fur.addColorStop(1, '#120e1c');
    const arm = () => {
      c.beginPath();
      c.moveTo(W + 10, H * 0.2);
      c.bezierCurveTo(W * 0.7, H * 0.16, W * 0.46, H * 0.2, W * 0.36, H * 0.12);
      c.bezierCurveTo(W * 0.24, H * 0.0, W * 0.03, H * 0.06, W * 0.02, H * 0.5);
      c.bezierCurveTo(W * 0.03, H * 0.94, W * 0.24, H * 1.0, W * 0.36, H * 0.88);
      c.bezierCurveTo(W * 0.46, H * 0.8, W * 0.7, H * 0.84, W + 10, H * 0.8);
      c.closePath();
    };
    c.save();
    c.shadowColor = 'rgba(10,4,30,0.55)';
    c.shadowBlur = H * 0.08;
    c.shadowOffsetY = H * 0.03;
    arm();
    c.fillStyle = fur;
    c.fill();
    c.restore();
    // rim light
    c.save();
    arm();
    c.clip();
    c.lineWidth = H * 0.06;
    c.strokeStyle = 'rgba(186,160,255,0.5)';
    arm();
    c.stroke();
    // little fur strokes
    c.strokeStyle = 'rgba(150,130,190,0.22)';
    c.lineWidth = H * 0.012;
    for (let i = 0; i < 46; i++) {
      const x = W * (0.32 + ((i * 37) % 68) / 100);
      const y = H * (0.24 + ((i * 53) % 54) / 100);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - H * 0.09, y + H * 0.012);
      c.stroke();
    }
    c.restore();
    // beans
    const bean = (x: number, y: number, rx: number, ry: number, rot = 0) => {
      c.beginPath();
      c.ellipse(x * W, y * H, rx * H, ry * H, rot, 0, Math.PI * 2);
      const g = c.createRadialGradient(x * W - rx * H * 0.3, y * H - ry * H * 0.4, 0, x * W, y * H, Math.max(rx, ry) * H);
      g.addColorStop(0, '#ffd9e6');
      g.addColorStop(0.55, '#ff9dbd');
      g.addColorStop(1, '#d9608c');
      c.fillStyle = g;
      c.fill();
    };
    bean(0.235, 0.5, 0.2, 0.24);
    bean(0.105, 0.2, 0.1, 0.085, 0.5);
    bean(0.063, 0.4, 0.105, 0.08, 0.12);
    bean(0.063, 0.61, 0.105, 0.08, -0.12);
    bean(0.105, 0.81, 0.1, 0.085, -0.5);
  });
}
