/** Procedural canvas textures for floors, wallpapers, window views and paintings. */
import * as THREE from 'three';
import { mulberry32 } from '../../core/util';
import { ownTexture } from '../../three/ownTexture';
import { tint } from './items/kit';

export type FloorStyle = 'wood' | 'tile' | 'checker' | 'carpet' | 'marble' | 'sand' | 'cloud' | 'grass' | 'tatami' | 'stone' | 'water';
export type WallStyle = 'plain' | 'stripes' | 'dots' | 'hearts' | 'stars' | 'panel' | 'brick' | 'tiles' | 'wood' | 'damask' | 'waves' | 'leaves' | 'shoji' | 'paws' | 'fish' | 'rainbow';
export type SkyStyle = 'day' | 'sunset' | 'night' | 'underwater' | 'dawn';

const cache = new Map<string, THREE.DataTexture>();

/** `plain`: its main colour, for a phone that cannot draw it */
function make(key: string, w: number, h: number, plain: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  const t = ownTexture(w, h, draw, plain);
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  cache.set(key, t);
  return t;
}

function heart(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.beginPath();
  g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x - s * 0.6, y - s * 0.1, x - s * 0.3, y - s * 0.6, x, y - s * 0.25);
  g.bezierCurveTo(x + s * 0.3, y - s * 0.6, x + s * 0.6, y - s * 0.1, x, y + s * 0.35);
  g.fill();
}

function paw(g: CanvasRenderingContext2D, x: number, y: number, s: number, turn: number) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  for (const [px, py, rx, ry] of [
    [0, 0.2, 0.42, 0.34],
    [-0.5, -0.12, 0.17, 0.23],
    [-0.19, -0.42, 0.18, 0.25],
    [0.19, -0.42, 0.18, 0.25],
    [0.5, -0.12, 0.17, 0.23],
  ]) {
    g.beginPath();
    g.ellipse(px * s, py * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

function star(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

/** Floor texture covering 1 world unit per repeat (256 px). */
export function floorTexture(style: FloorStyle, c1: string, c2?: string): THREE.DataTexture {
  const b = c2 ?? tint(c1, -0.06);
  return make(`floor:${style}:${c1}:${b}`, 256, 256, c1, (g, w, h) => {
    const r = mulberry32(5);
    g.fillStyle = c1;
    g.fillRect(0, 0, w, h);
    switch (style) {
      case 'wood': {
        for (let i = 0; i < 4; i++) {
          const y = i * 64;
          g.fillStyle = i % 2 ? c1 : tint(c1, -0.03);
          g.fillRect(0, y, w, 64);
          for (let k = 0; k < 9; k++) {
            g.strokeStyle = tint(c1, -0.07 + r() * 0.03);
            g.globalAlpha = 0.35;
            g.lineWidth = 1;
            g.beginPath();
            const yy = y + 6 + r() * 52;
            g.moveTo(0, yy);
            g.bezierCurveTo(w * 0.3, yy + (r() - 0.5) * 6, w * 0.6, yy + (r() - 0.5) * 6, w, yy);
            g.stroke();
          }
          g.globalAlpha = 1;
          g.fillStyle = tint(c1, -0.16);
          g.fillRect(0, y, w, 2);
          const off = (i % 2) * 128 + 40;
          g.fillRect(off % w, y, 2, 64);
        }
        break;
      }
      case 'tile':
      case 'checker': {
        const n = style === 'tile' ? 2 : 2;
        const s = w / n;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            g.fillStyle = style === 'checker' ? ((i + j) % 2 ? b : c1) : c1;
            g.fillRect(i * s, j * s, s, s);
            g.fillStyle = 'rgba(255,255,255,0.18)';
            g.fillRect(i * s + 6, j * s + 6, s - 12, 10);
          }
        g.strokeStyle = style === 'tile' ? b : tint(b, -0.05);
        g.lineWidth = 4;
        for (let i = 0; i <= n; i++) {
          g.beginPath();
          g.moveTo(i * s, 0);
          g.lineTo(i * s, h);
          g.moveTo(0, i * s);
          g.lineTo(w, i * s);
          g.stroke();
        }
        break;
      }
      case 'carpet': {
        for (let i = 0; i < 2600; i++) {
          g.fillStyle = r() > 0.5 ? tint(c1, 0.04) : tint(c1, -0.04);
          g.globalAlpha = 0.5;
          g.fillRect(r() * w, r() * h, 2, 2);
        }
        g.globalAlpha = 1;
        break;
      }
      case 'marble': {
        g.strokeStyle = b;
        for (let i = 0; i < 7; i++) {
          g.globalAlpha = 0.25 + r() * 0.2;
          g.lineWidth = 1 + r() * 2;
          g.beginPath();
          let x = r() * w;
          let y = 0;
          g.moveTo(x, y);
          while (y < h) {
            x += (r() - 0.5) * 40;
            y += 20 + r() * 20;
            g.lineTo(x, y);
          }
          g.stroke();
        }
        g.globalAlpha = 1;
        g.strokeStyle = 'rgba(255,255,255,0.5)';
        g.lineWidth = 2;
        g.strokeRect(0, 0, w, h);
        break;
      }
      case 'sand': {
        for (let i = 0; i < 3000; i++) {
          g.fillStyle = r() > 0.5 ? tint(c1, 0.05) : tint(c1, -0.06);
          g.globalAlpha = 0.6;
          g.fillRect(r() * w, r() * h, 1.5, 1.5);
        }
        g.globalAlpha = 0.25;
        g.strokeStyle = tint(c1, -0.1);
        for (let i = 0; i < 6; i++) {
          g.beginPath();
          const y = i * 44 + 10;
          g.moveTo(0, y);
          g.bezierCurveTo(80, y - 10, 170, y + 10, 256, y);
          g.stroke();
        }
        g.globalAlpha = 1;
        break;
      }
      case 'cloud': {
        g.fillStyle = b;
        for (let i = 0; i < 26; i++) {
          g.globalAlpha = 0.25;
          g.beginPath();
          g.arc(r() * w, r() * h, 18 + r() * 28, 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
        break;
      }
      case 'grass': {
        for (let i = 0; i < 1800; i++) {
          g.strokeStyle = r() > 0.5 ? tint(c1, 0.06) : tint(c1, -0.08);
          g.globalAlpha = 0.7;
          const x = r() * w;
          const y = r() * h;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + (r() - 0.5) * 3, y - 5);
          g.stroke();
        }
        g.globalAlpha = 1;
        break;
      }
      case 'tatami': {
        g.fillStyle = c1;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = tint(c1, -0.08);
        g.globalAlpha = 0.45;
        for (let y = 0; y < h; y += 4) {
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(w, y);
          g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = b;
        g.fillRect(0, 0, 8, h);
        g.fillRect(0, 0, w, 8);
        break;
      }
      case 'stone': {
        const s = 64;
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 4; i++) {
            g.fillStyle = tint(c1, (r() - 0.5) * 0.08);
            const off = (j % 2) * 32;
            g.beginPath();
            g.roundRect((i * s + off) % w, j * s, s - 5, s - 5, 10);
            g.fill();
          }
        break;
      }
      case 'water': {
        const grd = g.createLinearGradient(0, 0, w, h);
        grd.addColorStop(0, c1);
        grd.addColorStop(1, b);
        g.fillStyle = grd;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(255,255,255,0.35)';
        g.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          g.beginPath();
          const y = i * 32 + 8;
          g.moveTo(0, y);
          g.bezierCurveTo(60, y - 8, 120, y + 8, 256, y);
          g.stroke();
        }
        break;
      }
    }
  });
}

/** Wallpaper texture; one repeat = 1 world unit. */
export function wallTexture(style: WallStyle, c1: string, c2?: string): THREE.DataTexture {
  const b = c2 ?? tint(c1, 0.08);
  return make(`wall:${style}:${c1}:${b}`, 256, 256, c1, (g, w, h) => {
    const r = mulberry32(9);
    g.fillStyle = c1;
    g.fillRect(0, 0, w, h);
    switch (style) {
      case 'plain':
        for (let i = 0; i < 800; i++) {
          g.fillStyle = r() > 0.5 ? tint(c1, 0.02) : tint(c1, -0.02);
          g.fillRect(r() * w, r() * h, 2, 2);
        }
        break;
      case 'stripes':
        g.fillStyle = b;
        for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 26, h);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        for (let x = 0; x < w; x += 64) g.fillRect(x + 30, 0, 3, h);
        break;
      case 'dots':
        g.fillStyle = b;
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 4; i++) {
            g.beginPath();
            g.arc(i * 64 + (j % 2) * 32 + 16, j * 64 + 32, 7, 0, Math.PI * 2);
            g.fill();
          }
        break;
      case 'hearts':
        g.fillStyle = b;
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) heart(g, i * 64 + (j % 2) * 32 + 16, j * 64 + 32, 20);
        break;
      case 'paws':
        g.fillStyle = b;
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) paw(g, i * 64 + (j % 2) * 32 + 16, j * 64 + 32, 21, ((i + j) % 2 ? 0.4 : -0.35) + j * 0.1);
        break;
      case 'fish':
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 4; i++) {
            const x = i * 64 + (j % 2) * 32 + 16;
            const y = j * 64 + 32;
            const s = j % 2 ? -1 : 1;
            g.fillStyle = b;
            g.beginPath();
            g.ellipse(x, y, 17, 9.5, 0, 0, Math.PI * 2);
            g.fill();
            g.beginPath();
            g.moveTo(x - s * 13, y);
            g.lineTo(x - s * 26, y - 9);
            g.quadraticCurveTo(x - s * 21, y, x - s * 26, y + 9);
            g.fill();
            g.fillStyle = c1;
            g.beginPath();
            g.arc(x + s * 9, y - 2, 2.4, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = c1;
            g.lineWidth = 1.8;
            g.beginPath();
            g.arc(x + s * 1, y, 7, s > 0 ? -1 : Math.PI - 1, s > 0 ? 1 : Math.PI + 1);
            g.stroke();
          }
        break;
      case 'rainbow':
        for (let j = -1; j < 3; j++)
          for (let i = -1; i < 3; i++) {
            const x = i * 128 + (j % 2 ? 64 : 0) + 64;
            const y = j * 85.33 + 85;
            ['#ff9db0', '#ffc78f', '#ffeb9c', '#aee8bd', '#a5d5ff', '#ceb8ff'].forEach((c, k) => {
              g.strokeStyle = c;
              g.lineWidth = 6.4;
              g.beginPath();
              g.arc(x, y, 47 - k * 6, Math.PI, Math.PI * 2);
              g.stroke();
            });
            g.fillStyle = b;
            for (const s of [-1, 1])
              for (const [dx, dy, q] of [
                [22, 1, 9],
                [33, -4, 11],
                [44, 1, 9],
              ]) {
                g.beginPath();
                g.arc(x + s * dx, y + dy, q, 0, Math.PI * 2);
                g.fill();
              }
          }
        break;
      case 'stars':
        for (let i = 0; i < 40; i++) {
          g.fillStyle = i % 3 ? b : '#fff6c8';
          star(g, r() * w, r() * h, 3 + r() * 7);
        }
        break;
      case 'panel':
        g.fillStyle = b;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = tint(c1, -0.06);
        g.lineWidth = 6;
        g.strokeRect(24, 24, w - 48, h - 48);
        g.strokeStyle = 'rgba(255,255,255,0.6)';
        g.lineWidth = 2;
        g.strokeRect(30, 30, w - 60, h - 60);
        break;
      case 'brick':
        for (let j = 0; j < 8; j++)
          for (let i = 0; i < 4; i++) {
            g.fillStyle = tint(c1, (r() - 0.5) * 0.07);
            g.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28);
          }
        g.fillStyle = b;
        g.globalCompositeOperation = 'destination-over';
        g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'source-over';
        break;
      case 'tiles':
        g.fillStyle = b;
        for (let j = 0; j < 8; j++)
          for (let i = 0; i < 8; i++) {
            g.fillStyle = (i + j) % 2 ? b : c1;
            g.fillRect(i * 32, j * 32, 32, 32);
          }
        g.strokeStyle = 'rgba(255,255,255,0.65)';
        g.lineWidth = 2;
        for (let i = 0; i <= 8; i++) {
          g.beginPath();
          g.moveTo(i * 32, 0);
          g.lineTo(i * 32, h);
          g.moveTo(0, i * 32);
          g.lineTo(w, i * 32);
          g.stroke();
        }
        break;
      case 'wood':
        for (let i = 0; i < 8; i++) {
          g.fillStyle = tint(c1, (r() - 0.5) * 0.06);
          g.fillRect(i * 32, 0, 30, h);
        }
        g.fillStyle = tint(c1, -0.15);
        for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 30, 0, 2, h);
        break;
      case 'damask':
        g.fillStyle = b;
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 2; i++) {
            const x = i * 128 + (j % 2) * 64 + 64;
            const y = j * 128 + 64;
            g.beginPath();
            g.ellipse(x, y, 18, 34, 0, 0, Math.PI * 2);
            g.fill();
            for (const s of [-1, 1]) {
              g.beginPath();
              g.ellipse(x + s * 22, y + 8, 10, 22, s * 0.6, 0, Math.PI * 2);
              g.fill();
            }
            g.beginPath();
            g.arc(x, y - 44, 7, 0, Math.PI * 2);
            g.fill();
          }
        break;
      case 'waves':
        g.strokeStyle = b;
        g.lineWidth = 10;
        for (let y = 16; y < h; y += 48) {
          g.beginPath();
          for (let x = 0; x <= w; x += 4) g.lineTo(x, y + Math.sin((x / w) * Math.PI * 4) * 10);
          g.stroke();
        }
        break;
      case 'leaves':
        for (let i = 0; i < 26; i++) {
          g.fillStyle = r() > 0.5 ? b : tint(b, -0.08);
          g.save();
          g.translate(r() * w, r() * h);
          g.rotate(r() * Math.PI);
          g.beginPath();
          g.ellipse(0, 0, 6, 16, 0, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        break;
      case 'shoji':
        g.fillStyle = '#fbf6ec';
        g.fillRect(0, 0, w, h);
        g.fillStyle = c1;
        for (let i = 0; i <= 4; i++) {
          g.fillRect(i * 64 - 3, 0, 6, h);
          g.fillRect(0, i * 64 - 3, w, 6);
        }
        break;
    }
  });
}

/** Painted view through a window. */
export function skyTexture(style: SkyStyle): THREE.DataTexture {
  return make(
    `sky:${style}`,
    256,
    256,
    { day: '#cdeaff', dawn: '#ffd0e6', sunset: '#ffc69a', night: '#3c2f8a', underwater: '#5ec0d8' }[style],
    (g, w, h) => {
      const r = mulberry32(17);
      const stops: Record<SkyStyle, string[]> = {
        day: ['#8fd0ff', '#cdeaff', '#fff1f6'],
        dawn: ['#b9b3ff', '#ffd0e6', '#ffe9c8'],
        sunset: ['#ff9ab8', '#ffc69a', '#fff0c4'],
        night: ['#1d1650', '#3c2f8a', '#7a62d1'],
        underwater: ['#2d7fb8', '#5ec0d8', '#b8f0f0'],
      };
      const grd = g.createLinearGradient(0, 0, 0, h);
      stops[style].forEach((c, i, a) => grd.addColorStop(i / (a.length - 1), c));
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
      if (style === 'night') {
        for (let i = 0; i < 40; i++) {
          g.fillStyle = `rgba(255,250,220,${0.5 + r() * 0.5})`;
          star(g, r() * w, r() * h * 0.8, 1.5 + r() * 3);
        }
        g.fillStyle = '#fff3c8';
        g.beginPath();
        g.arc(w * 0.7, h * 0.28, 26, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = stops.night[1];
        g.beginPath();
        g.arc(w * 0.7 + 12, h * 0.28 - 8, 22, 0, Math.PI * 2);
        g.fill();
      } else if (style === 'underwater') {
        for (let i = 0; i < 18; i++) {
          g.strokeStyle = 'rgba(255,255,255,0.6)';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(r() * w, r() * h, 3 + r() * 6, 0, Math.PI * 2);
          g.stroke();
        }
        g.fillStyle = 'rgba(255,170,190,0.8)';
        for (let i = 0; i < 4; i++) {
          g.beginPath();
          g.ellipse(30 + i * 60, h - 10, 14, 40, 0, 0, Math.PI * 2);
          g.fill();
        }
      } else {
        g.fillStyle = style === 'sunset' ? '#fff7d6' : '#fffbe8';
        g.beginPath();
        g.arc(w * 0.72, h * 0.32, 22, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.92)';
        for (let i = 0; i < 4; i++) {
          const x = r() * w;
          const y = h * 0.2 + r() * h * 0.35;
          for (let k = 0; k < 4; k++) {
            g.beginPath();
            g.arc(x + k * 14, y + (k % 2) * -6, 12 + (k % 2) * 5, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.fillStyle = style === 'day' ? '#a9dfb0' : '#c7a8e8';
        g.beginPath();
        g.moveTo(0, h);
        g.bezierCurveTo(w * 0.3, h * 0.7, w * 0.6, h * 0.95, w, h * 0.75);
        g.lineTo(w, h);
        g.fill();
      }
    },
    false,
  );
}

/** A painted landscape for the frames on the wall. */
export function paintingTexture(seed: number): THREE.DataTexture {
  return make(
    `paint:${seed}`,
    256,
    200,
    '#ffd1e0',
    (g, w, h) => {
      const r = mulberry32(seed * 31 + 7);
      const pals = [
        ['#ffd1e0', '#ffb38a', '#9fe0c9', '#7f67d4'],
        ['#cfe8ff', '#ffe39a', '#f59ab5', '#6fbf73'],
        ['#e3d8ff', '#ff9ab8', '#ffe1ec', '#4b3a8c'],
        ['#fff1c4', '#f7a8c4', '#b9a5f0', '#3fb595'],
      ];
      const p = pals[seed % pals.length];
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, p[0]);
      grd.addColorStop(1, p[1]);
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fffbe8';
      g.beginPath();
      g.arc(w * (0.25 + r() * 0.5), h * 0.35, 22 + r() * 10, 0, Math.PI * 2);
      g.fill();
      for (let k = 0; k < 3; k++) {
        g.fillStyle = k === 2 ? p[3] : k === 1 ? p[2] : tint(p[2], 0.1);
        g.beginPath();
        g.moveTo(0, h);
        const base = h * (0.55 + k * 0.12);
        g.lineTo(0, base);
        for (let x = 0; x <= w; x += 32) g.lineTo(x, base - Math.sin(x * 0.02 + r() * 3) * 16 - r() * 8);
        g.lineTo(w, h);
        g.fill();
      }
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = 8;
      g.strokeRect(0, 0, w, h);
    },
    false,
  );
}
