/**
 * Procedural canvas textures for the cat: iris, knit, pyjama stars,
 * strawberry seeds, velvet, ermine and a living galaxy cloth.
 */
import * as THREE from 'three';
import { mulberry32 } from '../core/util';

const cache = new Map<string, THREE.CanvasTexture>();

function make(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat = 1) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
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

/** Amber-gold iris with fine radial striations (pupil is drawn in the shader). */
export function irisTexture(variant: 'amber' | 'celestial' = 'amber') {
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
      grd.addColorStop(0, '#120a2c');
      grd.addColorStop(0.4, '#4a37a8');
      grd.addColorStop(0.62, '#8f7cf2');
      grd.addColorStop(0.8, '#e4c8ff');
      grd.addColorStop(0.92, '#6f4bc4');
      grd.addColorStop(1, '#1a0f3c');
    }
    g.fillStyle = grd;
    g.beginPath();
    g.arc(c, c, c, 0, Math.PI * 2);
    g.fill();
    const r = mulberry32(7);
    for (let i = 0; i < 220; i++) {
      const a = r() * Math.PI * 2;
      const r0 = c * (0.3 + r() * 0.15);
      const r1 = c * (0.78 + r() * 0.14);
      g.strokeStyle = r() < 0.55 ? `rgba(255,236,170,${0.08 + r() * 0.12})` : `rgba(70,35,5,${0.1 + r() * 0.15})`;
      if (variant === 'celestial') g.strokeStyle = r() < 0.6 ? `rgba(230,220,255,${0.1 + r() * 0.15})` : `rgba(30,10,80,0.2)`;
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
