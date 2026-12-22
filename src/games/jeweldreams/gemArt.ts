/**
 * Faceted gem artwork, drawn with Canvas2D and cached as sprites per
 * colour/size. Cushion-cut stones with a bright table, four shaded crown
 * facets, a crisp rim, a specular glint and a soft contact shadow — sharp at
 * any zoom because sprites are re-rendered for the on-screen pixel size.
 * Every jewel colour has its own table cut (star, round, diamond ...), so
 * jewels differ in more than colour alone.
 */
import { jewelOf, type Cut } from './palette';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const v = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
}

export function rgbToHsl({ r, g, b }: RGB): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

export function hsl(h: number, s: number, l: number, a = 1) {
  return `hsla(${(h * 360).toFixed(1)}, ${(Math.max(0, Math.min(1, s)) * 100).toFixed(1)}%, ${(Math.max(0, Math.min(1, l)) * 100).toFixed(1)}%, ${a})`;
}

/** Shade a hex colour: dl shifts lightness, ds saturation. */
export function shade(hex: string, dl: number, ds = 0, a = 1) {
  const [h, s, l] = rgbToHsl(hexToRgb(hex));
  return hsl(h, s + ds, l + dl, a);
}

export function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** The outline of a jewel's table, centred at (cx, cy) with radius r. */
function tablePath(ctx: CanvasRenderingContext2D, cut: Cut, cx: number, cy: number, r: number) {
  const polyPath = (n: number, rot: number, rr0: number, inner = 0) => {
    ctx.beginPath();
    const m = inner ? n * 2 : n;
    for (let i = 0; i < m; i++) {
      const a = rot + (i / m) * Math.PI * 2;
      const q = inner && i % 2 ? inner : rr0;
      if (i) ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
      else ctx.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
    }
    ctx.closePath();
  };
  switch (cut) {
    case 'round':
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      return;
    case 'diamond':
      return polyPath(4, 0, r * 1.22);
    case 'hex':
      return polyPath(6, 0, r * 1.12);
    case 'trillion':
      ctx.save();
      cy += r * 0.16;
      polyPath(3, -Math.PI / 2, r * 1.32);
      ctx.restore();
      return;
    case 'star':
      return polyPath(5, -Math.PI / 2, r * 1.34, r * 0.62);
    case 'flower': {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const q = r * (0.98 + 0.2 * Math.cos(a * 4));
        if (i) ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
        else ctx.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
      }
      ctx.closePath();
      return;
    }
    case 'emerald':
      return rr(ctx, cx - r * 0.62, cy - r * 1.05, r * 1.24, r * 2.1, r * 0.3);
    default:
      return rr(ctx, cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8, r * 0.34);
  }
}

export interface GemDrawOpts {
  /** 0..1 extra brightness for selection / glints */
  glow?: number;
  shadow?: boolean;
  /** draw a small high-contrast symbol for colour-blind players */
  symbol?: number;
}

const SYMBOLS = ['●', '▲', '■', '◆', '★', '♥', '✚', '◗', '⬟', '✿', '☾', '▼', '⬢', '✦', '♣', '♠', '◐', '◑', '⬣', '✱', '❖', '⊕', '⊗', '♦', '☀'];

/** Draw one gem centred in a box at (x, y) with side `s` (CSS px in ctx space). */
export function drawGem(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, opts: GemDrawOpts = {}) {
  const pad = s * 0.07;
  const gx = x + pad;
  const gy = y + pad;
  const gs = s - pad * 2;
  const r = gs * 0.26;
  const [h, sat, l] = rgbToHsl(hexToRgb(color));
  const glow = opts.glow ?? 0;
  const L = (d: number) => Math.min(0.97, l + d + glow * 0.12);

  // contact shadow
  if (opts.shadow !== false) {
    const sh = ctx.createRadialGradient(x + s / 2, y + s * 0.62, gs * 0.1, x + s / 2, y + s * 0.62, gs * 0.62);
    sh.addColorStop(0, 'rgba(20,8,40,0.38)');
    sh.addColorStop(1, 'rgba(20,8,40,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(x - s * 0.1, y + s * 0.1, s * 1.2, s * 1.0);
  }

  // body
  rr(ctx, gx, gy, gs, gs, r);
  const body = ctx.createLinearGradient(gx, gy, gx + gs, gy + gs);
  body.addColorStop(0, hsl(h, sat + 0.05, L(0.1)));
  body.addColorStop(0.55, hsl(h, sat + 0.08, L(-0.02)));
  body.addColorStop(1, hsl(h, sat + 0.1, L(-0.14)));
  ctx.fillStyle = body;
  ctx.fill();

  // crown facets (four trapezoids between rim and table)
  const t = gs * 0.25; // inset of the table
  const tx = gx + t;
  const ty = gy + t;
  const ts = gs - t * 2;
  const cx0 = gx + r * 0.3;
  const cy0 = gy + r * 0.3;
  const cx1 = gx + gs - r * 0.3;
  const cy1 = gy + gs - r * 0.3;
  const facet = (pts: number[], fill: string) => {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  ctx.save();
  rr(ctx, gx, gy, gs, gs, r);
  ctx.clip();
  facet([cx0, cy0, cx1, cy0, tx + ts, ty, tx, ty], hsl(h, sat, L(0.15), 0.85)); // top
  facet([cx0, cy0, tx, ty, tx, ty + ts, cx0, cy1], hsl(h, sat, L(0.05), 0.7)); // left
  facet([cx1, cy0, cx1, cy1, tx + ts, ty + ts, tx + ts, ty], hsl(h, sat + 0.05, L(-0.08), 0.7)); // right
  facet([cx0, cy1, tx, ty + ts, tx + ts, ty + ts, cx1, cy1], hsl(h, sat + 0.08, L(-0.14), 0.75)); // bottom
  // facet edges
  ctx.strokeStyle = hsl(h, sat * 0.6, L(0.32), 0.55);
  ctx.lineWidth = Math.max(0.6, gs * 0.018);
  ctx.beginPath();
  ctx.moveTo(cx0, cy0);
  ctx.lineTo(tx, ty);
  ctx.moveTo(cx1, cy0);
  ctx.lineTo(tx + ts, ty);
  ctx.moveTo(cx0, cy1);
  ctx.lineTo(tx, ty + ts);
  ctx.moveTo(cx1, cy1);
  ctx.lineTo(tx + ts, ty + ts);
  ctx.stroke();
  ctx.restore();

  // table: its shape is the jewel's own cut
  const cut = jewelOf(color)?.cut ?? 'cushion';
  tablePath(ctx, cut, x + s / 2, y + s / 2, ts * 0.56);
  const tab = ctx.createLinearGradient(tx, ty, tx + ts, ty + ts);
  tab.addColorStop(0, hsl(h, sat - 0.05, L(0.24)));
  tab.addColorStop(0.5, hsl(h, sat, L(0.09)));
  tab.addColorStop(1, hsl(h, sat + 0.05, L(0.0)));
  ctx.fillStyle = tab;
  ctx.fill();
  ctx.strokeStyle = l > 0.8 ? hsl(h, sat * 0.6, l - 0.22, 0.55) : hsl(h, sat * 0.5, L(0.36), 0.65);
  ctx.lineWidth = Math.max(0.6, gs * 0.028);
  ctx.stroke();
  // rim
  rr(ctx, gx, gy, gs, gs, r);
  ctx.strokeStyle = hsl(h, sat + 0.1, Math.max(0.08, l - 0.32), 0.95);
  ctx.lineWidth = Math.max(1, gs * 0.05);
  ctx.stroke();
  rr(ctx, gx + gs * 0.04, gy + gs * 0.04, gs * 0.92, gs * 0.92, r * 0.85);
  ctx.strokeStyle = `rgba(255,255,255,${0.28 + glow * 0.3})`;
  ctx.lineWidth = Math.max(0.6, gs * 0.025);
  ctx.stroke();

  // glint
  ctx.save();
  ctx.translate(gx + gs * 0.3, gy + gs * 0.27);
  ctx.rotate(-0.6);
  const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, gs * 0.2);
  gl.addColorStop(0, `rgba(255,255,255,${0.95})`);
  gl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl;
  ctx.scale(1.6, 0.6);
  ctx.beginPath();
  ctx.arc(0, 0, gs * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // tiny star sparkle
  const sx = gx + gs * 0.72;
  const sy = gy + gs * 0.7;
  const ss = gs * (0.07 + glow * 0.08);
  ctx.fillStyle = `rgba(255,255,255,${0.55 + glow * 0.45})`;
  ctx.beginPath();
  ctx.moveTo(sx, sy - ss * 2);
  ctx.quadraticCurveTo(sx, sy, sx + ss * 2, sy);
  ctx.quadraticCurveTo(sx, sy, sx, sy + ss * 2);
  ctx.quadraticCurveTo(sx, sy, sx - ss * 2, sy);
  ctx.quadraticCurveTo(sx, sy, sx, sy - ss * 2);
  ctx.fill();

  if (opts.symbol !== undefined) {
    const sym = SYMBOLS[opts.symbol % SYMBOLS.length];
    ctx.font = `800 ${Math.round(gs * 0.42)}px 'Baloo 2', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(1.5, gs * 0.08);
    ctx.strokeStyle = 'rgba(30,14,50,0.85)';
    ctx.strokeText(sym, x + s / 2, y + s / 2 + gs * 0.03);
    ctx.fillStyle = '#fff';
    ctx.fillText(sym, x + s / 2, y + s / 2 + gs * 0.03);
  }
}

export function symbolFor(i: number) {
  // U+FE0E asks for the plain text glyph, never a colour emoji
  return SYMBOLS[i % SYMBOLS.length] + '\uFE0E';
}

/** Empty target cell: a soft tinted socket that hints the colour that belongs there. */
export function drawSocket(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, opts: { symbol?: number; alpha?: number } = {}) {
  const pad = s * 0.1;
  const [h, sat, l] = rgbToHsl(hexToRgb(color));
  const a = opts.alpha ?? 1;
  rr(ctx, x + pad, y + pad, s - pad * 2, s - pad * 2, s * 0.2);
  const g = ctx.createLinearGradient(x, y, x, y + s);
  g.addColorStop(0, hsl(h, sat * 0.85, Math.min(0.88, l * 0.82 + 0.08), 0.78 * a));
  g.addColorStop(1, hsl(h, sat * 0.9, Math.min(0.8, l * 0.78), 0.84 * a));
  ctx.fillStyle = g;
  ctx.fill();
  // a soft dark well in the middle so empty sockets read as holes
  const w = ctx.createRadialGradient(x + s / 2, y + s * 0.56, 0, x + s / 2, y + s * 0.56, s * 0.42);
  w.addColorStop(0, `rgba(20,12,40,${0.32 * a})`);
  w.addColorStop(1, 'rgba(20,12,40,0)');
  ctx.fillStyle = w;
  ctx.fill();
  ctx.strokeStyle = hsl(h, sat * 0.5, Math.max(0.2, l - 0.1), 0.35 * a);
  ctx.lineWidth = Math.max(0.6, s * 0.04);
  ctx.stroke();
  if (opts.symbol !== undefined) {
    ctx.font = `800 ${Math.round(s * 0.36)}px 'Baloo 2', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = hsl(h, sat * 0.7, Math.max(0.18, l - 0.25), 0.75 * a);
    ctx.fillText(symbolFor(opts.symbol), x + s / 2, y + s / 2 + s * 0.03);
  }
}

/* ---------------- sprite cache ---------------- */

const sprites = new Map<string, HTMLCanvasElement>();

/** A cached canvas of a gem at `px` device pixels (square, with shadow margin). */
export function gemSprite(color: string, px: number, glow = 0, symbol?: number): HTMLCanvasElement {
  const size = Math.max(4, Math.round(px));
  const key = `${color}|${size}|${glow}|${symbol ?? ''}`;
  let c = sprites.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  const m = Math.ceil(size * 0.2);
  c.width = size + m * 2;
  c.height = size + m * 2;
  const ctx = c.getContext('2d')!;
  drawGem(ctx, m, m, size, color, { glow, symbol });
  if (sprites.size > 900) sprites.clear();
  sprites.set(key, c);
  return c;
}

export const spriteMargin = (px: number) => Math.ceil(Math.max(4, Math.round(px)) * 0.2);

/** The solid setting behind a jewel that is home: finished areas have no gaps. */
export function plateColour(color: string) {
  const [h, sat, l] = rgbToHsl(hexToRgb(color));
  return hsl(h, sat * (l > 0.9 ? 0.4 : 0.95), l > 0.8 ? l - 0.16 : Math.max(0.1, l * 0.66));
}

/** The dark seat a loose jewel rests on, with just a breath of the colour that belongs there. */
function drawSeat(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  const [h, sat] = rgbToHsl(hexToRgb(color));
  const pad = s * 0.03;
  rr(ctx, x + pad, y + pad, s - pad * 2, s - pad * 2, s * 0.2);
  ctx.fillStyle = hsl(h, Math.min(0.55, sat * 0.6), 0.15);
  ctx.fill();
}

/** An open spot: a dark hole with a bright rim and a small gem in the colour it wants. */
function drawHole(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, symbol?: number) {
  const [h, sat, l] = rgbToHsl(hexToRgb(color));
  const dark = l < 0.3;
  const pad = s * 0.07;
  rr(ctx, x + pad, y + pad, s - pad * 2, s - pad * 2, s * 0.24);
  const g = ctx.createLinearGradient(x, y, x, y + s);
  g.addColorStop(0, 'rgba(8,3,20,0.95)');
  g.addColorStop(1, hsl(h, sat * 0.8, dark ? 0.16 : 0.2, 0.95));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = dark ? hsl(h, Math.max(0.35, sat), 0.5) : hsl(h, sat, Math.min(0.92, l + 0.04));
  ctx.lineWidth = Math.max(1, s * 0.095);
  ctx.stroke();
  const k = s * 0.36;
  drawGem(ctx, x + (s - k) / 2, y + (s - k) / 2, k, color, { shadow: false, symbol });
}

const wells = new Map<string, HTMLCanvasElement>();

/** Cached sprite of a jewel's place on the board (same margins as gemSprite). */
export function wellSprite(color: string, px: number, kind: 'seat' | 'hole', symbol?: number): HTMLCanvasElement {
  const size = Math.max(4, Math.round(px));
  const key = `${color}|${size}|${kind}|${symbol ?? ''}`;
  let c = wells.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  const m = Math.ceil(size * 0.2);
  c.width = size + m * 2;
  c.height = size + m * 2;
  const ctx = c.getContext('2d')!;
  if (kind === 'seat') drawSeat(ctx, m, m, size, color);
  else drawHole(ctx, m, m, size, color, symbol);
  if (wells.size > 900) wells.clear();
  wells.set(key, c);
  return c;
}
export function clearGemSprites() {
  sprites.clear();
  wells.clear();
}
