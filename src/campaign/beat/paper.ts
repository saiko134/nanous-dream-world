/** A sheet of glass over the stage to draw on, with sparks. */
import type { Diorama } from '../diorama';

export class Glass {
  c = document.createElement('canvas');
  g: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  private sparks: { x: number; y: number; vx: number; vy: number; t: number; c: string; r: number }[] = [];
  private words: { x: number; y: number; t: number; s: string; c: string }[] = [];
  constructor(private d: Diorama) {
    this.c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    this.g = this.c.getContext('2d')!;
    d.host.append(this.c);
    this.fit();
  }
  private fit() {
    const { w, h } = this.d.size;
    const k = Math.min(2, devicePixelRatio || 1);
    if (this.c.width !== Math.round(w * k) || this.c.height !== Math.round(h * k)) {
      this.c.width = Math.round(w * k);
      this.c.height = Math.round(h * k);
    }
    this.w = w;
    this.h = h;
    this.g.setTransform(k, 0, 0, k, 0, 0);
  }
  clear() {
    this.fit();
    this.g.globalAlpha = 1;
    this.g.globalCompositeOperation = 'source-over';
    this.g.clearRect(0, 0, this.w, this.h);
  }
  burst(x: number, y: number, c: string, n = 10, v = 190) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + Math.random();
      const q = v * (0.5 + Math.random() * 0.7);
      this.sparks.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 40, t: 0, c: i % 3 ? c : '#ffffff', r: 2 + Math.random() * 3.5 });
    }
  }
  word(x: number, y: number, s: string, c = '#fff6d8') {
    this.words.push({ x, y, t: 0, s, c });
  }
  after(dt: number) {
    const { g } = this;
    g.globalCompositeOperation = 'lighter';
    this.sparks = this.sparks.filter((s) => (s.t += dt) < 0.6);
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 320 * dt;
      g.globalAlpha = 1 - s.t / 0.6;
      g.fillStyle = s.c;
      g.beginPath();
      g.arc(s.x, s.y, s.r * (1 - s.t), 0, 7);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    this.words = this.words.filter((s) => (s.t += dt) < 0.7);
    g.textAlign = 'center';
    g.font = '800 19px "Baloo 2", sans-serif';
    g.lineWidth = 5;
    g.lineJoin = 'round';
    for (const s of this.words) {
      g.globalAlpha = Math.min(1, (0.7 - s.t) * 4);
      const y = s.y - s.t * 46;
      g.strokeStyle = 'rgba(40,18,84,.85)';
      g.strokeText(s.s, s.x, y);
      g.fillStyle = s.c;
      g.fillText(s.s, s.x, y);
    }
    g.globalAlpha = 1;
  }
  remove() {
    this.c.remove();
  }
}
