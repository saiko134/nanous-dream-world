/** The dream ticket as a picture, to keep between your photos: the best place to find a code again. */
import type { CatLook } from '../cat/CatRig';
import { drawPortrait } from '../cat/portraits';
import { showCode } from '../core/dreamCode';
import { mulberry32 } from '../core/util';
import { PUFFS } from './Logo';

const W = 1080;
const H = 1350;
const UI = "'Baloo 2', sans-serif";

function star(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const d = i % 2 ? r * 0.28 : r;
    g.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
  }
  g.closePath();
  g.fill();
}

export async function ticketPhoto(code: string, name: string, look: CatLook): Promise<Blob> {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const cat = new Image();
  cat.src = drawPortrait(look, 'full', 640);
  await Promise.all([cat.decode(), document.fonts?.load(`800 80px ${UI}`), document.fonts?.load("120px 'Grand Hotel'")]);

  // the night
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#221a4a');
  sky.addColorStop(0.55, '#5b3fa8');
  sky.addColorStop(1, '#c98fe0');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const rnd = mulberry32(7);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(255, 244, 205, ${0.25 + rnd() * 0.7})`;
    const [x, y, r] = [rnd() * W, rnd() * 820, 4 + rnd() * rnd() * 20];
    // not between the letters
    if (y > 200 || Math.abs(x - W / 2) > 360) star(g, x, y, r);
  }
  const glow = g.createRadialGradient(W / 2, 500, 60, W / 2, 500, 470);
  glow.addColorStop(0, 'rgba(255, 226, 160, 0.75)');
  glow.addColorStop(1, 'rgba(255, 226, 160, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, 1000);

  g.textAlign = 'center';
  g.lineJoin = 'round';
  const words = (text: string, y: number, font: string, fill: string, edge?: string, width = 0) => {
    g.font = font;
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = width;
      g.strokeText(text, W / 2, y, W - 120);
    }
    g.fillStyle = fill;
    g.fillText(text, W / 2, y, W - 120);
  };
  words(`${name}'s dream`, 150, "124px 'Grand Hotel'", '#ffe2a0', '#43207c', 22);

  // a cloud for him to sit on: the one of the first screen
  for (const [down, fill] of [
    [12, '#e0d0fc'],
    [0, '#fff'],
  ] as const) {
    g.save();
    g.translate(W / 2 - 330, 668 + down);
    g.scale(1.65, 1.65);
    g.fillStyle = fill;
    g.beginPath();
    for (const [x, y, r] of PUFFS) {
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, Math.PI * 2);
    }
    g.roundRect(40, 84, 320, 34, 17);
    g.fill();
    g.restore();
  }
  g.drawImage(cat, W / 2 - 320, 172, 640, 640);

  // the ticket
  g.save();
  g.shadowColor = 'rgba(30, 10, 70, 0.5)';
  g.shadowBlur = 50;
  g.shadowOffsetY = 22;
  g.fillStyle = '#fff7ea';
  g.beginPath();
  g.roundRect(70, 890, W - 140, 330, 46);
  g.fill();
  g.restore();
  g.strokeStyle = '#e8b04e';
  g.lineWidth = 9;
  g.beginPath();
  g.roundRect(88, 908, W - 176, 294, 34);
  g.stroke();
  words('DREAM CODE', 976, `800 40px ${UI}`, '#7f67d4');
  words(showCode(code), 1084, `800 100px ${UI}`, '#33276a');
  words('New phone? Type this code there and everything is back.', 1160, `700 33px ${UI}`, '#7a5016');
  words(`${location.host}${location.pathname}`.replace(/\/(index\.html)?$/, ''), 1290, `700 34px ${UI}`, '#fff');
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
}
