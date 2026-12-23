/** What is on television in Duddley's house. One little picture, drawn a few times a second, for every screen at once. */
import * as THREE from 'three';
import { mulberry32 } from '../core/util';

const W = 256;
const H = 160;
const TAU = Math.PI * 2;
export const CHANNELS = ['Birds', 'Fish', 'Yarn Chase', 'Space', 'Weather'] as const;

let canvas: HTMLCanvasElement | null = null;
let texture: THREE.CanvasTexture | null = null;
let channel = 0;
let last = -1;

/** the picture itself: every screen in the house shows it */
export function tellyTexture(): THREE.CanvasTexture {
  if (texture) return texture;
  canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  draw(1.4);
  return texture;
}
export const nextChannel = (): string => {
  channel = (channel + 1) % CHANNELS.length;
  last = -1;
  return CHANNELS[channel];
};

/** twelve pictures a second are plenty for a cartoon */
export function tellyTick(t: number) {
  if (!texture) return;
  const f = Math.floor(t * 12);
  if (f === last) return;
  last = f;
  draw(f / 12);
  texture.needsUpdate = true;
}

function sky(g: CanvasRenderingContext2D, a: string, b: string) {
  const k = g.createLinearGradient(0, 0, 0, H);
  k.addColorStop(0, a);
  k.addColorStop(1, b);
  g.fillStyle = k;
  g.fillRect(0, 0, W, H);
}
const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, sy = 1) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, r * sy, 0, 0, TAU);
  g.fill();
};
function cloud(g: CanvasRenderingContext2D, x: number, y: number, s: number, c = '#ffffff') {
  dot(g, x, y, 15 * s, c, 0.8);
  dot(g, x + 15 * s, y + 3 * s, 11 * s, c, 0.8);
  dot(g, x - 15 * s, y + 4 * s, 11 * s, c, 0.75);
}
function bird(g: CanvasRenderingContext2D, x: number, y: number, s: number, c: string, flap: number) {
  dot(g, x, y, 11 * s, c, 0.85);
  dot(g, x + 9 * s, y - 7 * s, 7 * s, c);
  dot(g, x + 11 * s, y - 8 * s, 1.7 * s, '#2a1f36');
  g.fillStyle = '#ffb02e';
  g.beginPath();
  g.moveTo(x + 15 * s, y - 9 * s);
  g.lineTo(x + 22 * s, y - 6 * s);
  g.lineTo(x + 15 * s, y - 4 * s);
  g.fill();
  g.fillStyle = '#ffffff';
  g.globalAlpha = 0.75;
  g.beginPath();
  g.ellipse(x - 3 * s, y - flap * 6 * s, 8 * s, 4 * s, -0.5 - flap * 0.7, 0, TAU);
  g.fill();
  g.globalAlpha = 1;
}
function fish(g: CanvasRenderingContext2D, x: number, y: number, s: number, c: string, dir: number, wag: number) {
  g.save();
  g.translate(x, y);
  g.scale(dir * s, s);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(-11, 0);
  g.lineTo(-22, -9 + wag * 4);
  g.lineTo(-22, 9 + wag * 4);
  g.fill();
  g.beginPath();
  g.ellipse(0, 0, 15, 9.5, 0, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.fillRect(-3, -9, 3.5, 18);
  dot(g, 8, -2, 2.6, '#ffffff');
  dot(g, 8.8, -2, 1.5, '#2a1f36');
  g.restore();
}
function cat(g: CanvasRenderingContext2D, x: number, y: number, step: number) {
  g.fillStyle = '#2b2440';
  g.beginPath();
  g.ellipse(x, y, 19, 11, 0, 0, TAU);
  g.fill();
  dot(g, x + 18, y - 11, 11, '#2b2440', 0.92);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + 18 + s * 10, y - 15);
    g.lineTo(x + 18 + s * 9, y - 27);
    g.lineTo(x + 18 + s * 1, y - 20);
    g.fill();
  }
  dot(g, x + 15, y - 12, 2.4, '#ffe07a');
  dot(g, x + 23, y - 12, 2.4, '#ffe07a');
  g.strokeStyle = '#2b2440';
  g.lineWidth = 5;
  g.lineCap = 'round';
  for (const [k, p] of [
    [-12, 0],
    [-5, 1.6],
    [8, 3.1],
    [14, 4.6],
  ]) {
    g.beginPath();
    g.moveTo(x + k, y + 7);
    g.lineTo(x + k + Math.sin(step + p) * 7, y + 19);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(x - 18, y - 2);
  g.quadraticCurveTo(x - 34, y - 8, x - 33, y - 24 + Math.sin(step * 0.5) * 4);
  g.stroke();
}

function draw(t: number) {
  const g = canvas!.getContext('2d')!;
  const r = mulberry32(9);
  if (channel === 0) {
    sky(g, '#8fd2ff', '#fff0dc');
    for (let i = 0; i < 3; i++) cloud(g, ((i * 110 + t * 9) % (W + 90)) - 45, 26 + i * 15, 0.8 + (i % 2) * 0.4);
    g.fillStyle = '#8b5a3c';
    g.fillRect(0, 118, W, 9);
    for (let i = 0; i < 5; i++) dot(g, 20 + i * 57, 116, 12, i % 2 ? '#8fcf8a' : '#79bd78', 0.7);
    bird(g, 74, 100 - Math.abs(Math.sin(t * 5)) * 9, 1.35, '#ff8fae', Math.sin(t * 18) * 0.5);
    bird(g, 158, 102, 1.2, '#ffd35c', Math.sin(t * 2) > 0.8 ? Math.sin(t * 30) * 0.6 : 0);
    bird(g, ((t * 62) % (W + 120)) - 50, 56 + Math.sin(t * 3) * 9, 1, '#7fb6ff', Math.sin(t * 24));
  } else if (channel === 1) {
    sky(g, '#3aa6d8', '#1c5f9e');
    for (let i = 0; i < 4; i++) {
      g.fillStyle = 'rgba(255,255,255,0.07)';
      g.beginPath();
      const x = i * 80 + Math.sin(t * 0.5 + i) * 14;
      g.moveTo(x, 0);
      g.lineTo(x + 26, 0);
      g.lineTo(x + 60, H);
      g.lineTo(x - 14, H);
      g.fill();
    }
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = i % 2 ? '#ff8fae' : '#7fe0a8';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(16 + i * 46, H);
      g.quadraticCurveTo(16 + i * 46 + Math.sin(t * 1.4 + i) * 12, H - 26, 16 + i * 46 + Math.sin(t * 1.4 + i) * 16, H - 34 - (i % 3) * 14);
      g.stroke();
    }
    const cols = ['#ffb04a', '#ff7f9f', '#ffe06a', '#c79bff'];
    for (let i = 0; i < 4; i++) {
      const dir = i % 2 ? -1 : 1;
      const x = ((t * (26 + i * 9) + i * 90) % (W + 80)) - 40;
      fish(g, dir > 0 ? x : W - x, 34 + i * 26 + Math.sin(t * 2 + i) * 6, 1.25 - i * 0.12, cols[i], dir, Math.sin(t * 9 + i));
    }
    for (let i = 0; i < 9; i++) dot(g, 30 + r() * 200, H - ((t * (22 + r() * 20) + r() * H) % H), 2 + r() * 3, 'rgba(255,255,255,0.6)');
  } else if (channel === 2) {
    sky(g, '#ffd9b0', '#ffe9ef');
    g.fillStyle = '#ffc3d4';
    for (let i = 0; i < 5; i++) g.fillRect(((i * 70 - t * 46) % 350) + ((i * 70 - t * 46) % 350 < -60 ? 350 : 0), 38, 34, 46);
    g.fillStyle = '#d99a6a';
    g.fillRect(0, 122, W, 40);
    g.fillStyle = '#c98652';
    for (let i = 0; i < 7; i++) g.fillRect(((((i * 44 - t * 110) % 308) + 308) % 308) - 30, 122, 4, 40);
    const x = 184 + Math.sin(t * 1.3) * 20;
    g.strokeStyle = '#ff6f9f';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x, 112);
    g.quadraticCurveTo(x - 60, 124 + Math.sin(t * 6) * 5, -10, 118);
    g.stroke();
    dot(g, x, 108, 14, '#ff7fa8');
    g.strokeStyle = '#ffc0d4';
    g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.ellipse(x, 108, 12, 5, t * 9 + i, 0, TAU);
      g.stroke();
    }
    cat(g, 88 + Math.sin(t * 1.3 - 0.7) * 24, 100 - Math.abs(Math.sin(t * 8)) * 6, t * 15);
  } else if (channel === 3) {
    sky(g, '#1b1548', '#5a3f9a');
    for (let i = 0; i < 46; i++) {
      const x = (((r() * W - t * (12 + r() * 26)) % W) + W) % W;
      dot(g, x, r() * H, 0.8 + r() * 1.5, '#fff6d8');
    }
    dot(g, 206, 42, 24, '#ffb07a');
    g.strokeStyle = '#ffe3a8';
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(206, 42, 40, 9, -0.3, 0, TAU);
    g.stroke();
    g.save();
    g.translate(92, 88 + Math.sin(t * 2) * 8);
    g.rotate(-0.16 + Math.sin(t * 1.4) * 0.07);
    g.fillStyle = Math.floor(t * 12) % 2 ? '#ffb02e' : '#ffe07a';
    g.beginPath();
    g.moveTo(-30, -9);
    g.lineTo(-58 - Math.random() * 14, 0);
    g.lineTo(-30, 9);
    g.fill();
    g.fillStyle = '#fff6ee';
    g.beginPath();
    g.ellipse(0, 0, 36, 15, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#ff7fa8';
    g.beginPath();
    g.moveTo(-18, -10);
    g.lineTo(-36, -25);
    g.lineTo(-34, -3);
    g.moveTo(-18, 10);
    g.lineTo(-36, 25);
    g.lineTo(-34, 3);
    g.fill();
    dot(g, 12, -1, 8, '#8fd8ff');
    g.restore();
  } else {
    sky(g, '#9ad8ff', '#d8f3ff');
    g.fillStyle = '#8fcf8a';
    g.beginPath();
    g.moveTo(16, 120);
    g.quadraticCurveTo(70, 40, 130, 76);
    g.quadraticCurveTo(200, 30, 240, 118);
    g.quadraticCurveTo(130, 158, 16, 120);
    g.fill();
    g.save();
    g.translate(66, 78);
    g.rotate(t * 0.5);
    g.strokeStyle = '#ffd35c';
    g.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.moveTo(Math.cos((i / 8) * TAU) * 19, Math.sin((i / 8) * TAU) * 19);
      g.lineTo(Math.cos((i / 8) * TAU) * 26, Math.sin((i / 8) * TAU) * 26);
      g.stroke();
    }
    g.restore();
    dot(g, 66, 78, 14, '#ffcf4a');
    cloud(g, 176 + Math.sin(t) * 5, 74, 1.1);
    g.strokeStyle = '#4f9be0';
    g.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const y = (t * 40 + i * 9) % 30;
      g.beginPath();
      g.moveTo(160 + i * 12, 88 + y);
      g.lineTo(157 + i * 12, 96 + y);
      g.stroke();
    }
    g.fillStyle = '#7a62d1';
    g.fillRect(0, 136, W, 24);
    g.fillStyle = '#ffffff';
    g.font = '700 14px system-ui, sans-serif';
    g.fillText('Sunny naps  ·  Fish for dinner  ·  Sunny naps', 10 - ((t * 24) % 150), 153);
  }
  // the shine of the glass
  const s = g.createLinearGradient(0, 0, W * 0.7, H);
  s.addColorStop(0, 'rgba(255,255,255,0.22)');
  s.addColorStop(0.35, 'rgba(255,255,255,0.05)');
  s.addColorStop(0.36, 'rgba(255,255,255,0)');
  g.fillStyle = s;
  g.fillRect(0, 0, W, H);
}
