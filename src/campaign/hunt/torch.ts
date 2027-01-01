/** A torch in the dark: everything is black except where your finger points. Eyes shine anyway. */
import { haptic, sfx } from '../../core/feedback';
import { clamp, damp } from '../../core/util';
import type { Diorama } from '../diorama';

export interface Eyes {
  /** on the screen */
  x: number;
  y: number;
  /** distance between them */
  s: number;
  color: string;
  /** 0 open, 1 shut */
  shut: number;
  /** where they look, -1 to 1 */
  to?: number;
  cross?: boolean;
  /** how far you are with this one, 0 to 1: a ring around it */
  ring?: number;
  wide?: number;
}

export class Torch {
  x: number;
  y: number;
  tx: number;
  ty: number;
  r: number;
  dark = 0.965;
  want = 0.965;
  private c = document.createElement('canvas');
  private g: CanvasRenderingContext2D;
  private motes = Array.from({ length: 26 }, (_, i) => ({ a: i * 2.4, r: ((i * 37) % 100) / 100, s: 0.6 + ((i * 13) % 10) / 10 }));
  constructor(
    private d: Diorama,
    size = 0.235,
  ) {
    const { w, h } = d.size;
    this.x = this.tx = w * 0.5;
    this.y = this.ty = h * 0.62;
    this.r = w * size;
    this.c.width = Math.round(w);
    this.c.height = Math.round(h);
    this.c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    this.g = this.c.getContext('2d')!;
    d.host.append(this.c);
  }
  aim = (x: number, y: number) => {
    this.tx = x;
    // a little above the finger, otherwise your own hand is in the way
    this.ty = y - this.r * 0.55;
  };
  /** 0 in the middle of the light, 1 at the edge */
  far(x: number, y: number) {
    return Math.hypot(x - this.x, y - this.y) / this.r;
  }
  draw(dt: number, t: number, eyes: Eyes[]) {
    const { g, d } = this;
    const { w, h } = d.size;
    if (this.c.width !== Math.round(w) || this.c.height !== Math.round(h)) {
      this.c.width = Math.round(w);
      this.c.height = Math.round(h);
    }
    this.x = damp(this.x, clamp(this.tx, 0, w), 16, dt);
    this.y = damp(this.y, clamp(this.ty, 0, h), 16, dt);
    this.dark = damp(this.dark, this.want, 2.4, dt);
    const r = this.r * (1 + Math.sin(t * 9) * 0.008 + Math.sin(t * 23) * 0.006);
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = `rgba(9,5,34,${this.dark})`;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out';
    let q = g.createRadialGradient(this.x, this.y, r * 0.55, this.x, this.y, r * 1.5);
    q.addColorStop(0, 'rgba(0,0,0,1)');
    q.addColorStop(0.42, 'rgba(0,0,0,.86)');
    q.addColorStop(0.62, 'rgba(0,0,0,.28)');
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    q = g.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 1.25);
    q.addColorStop(0, 'rgba(255,214,130,.20)');
    q.addColorStop(0.7, 'rgba(255,180,90,.13)');
    q.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    // dust that floats in the light
    g.fillStyle = 'rgba(255,240,200,.5)';
    for (const m of this.motes) {
      const a = m.a + t * 0.12 * m.s;
      g.beginPath();
      g.arc(this.x + Math.cos(a) * r * m.r, this.y + Math.sin(a * 1.3) * r * m.r, m.s * 1.3, 0, 7);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    for (const e of eyes) {
      const k = clamp((this.far(e.x, e.y) - 0.75) * 3, 0, 1);
      if (k > 0 && e.shut < 0.95) {
        g.globalAlpha = k * this.dark;
        for (const s of [-1, 1]) {
          const x = e.x + (s * e.s) / 2;
          const ry = e.s * 0.36 * (1 - e.shut);
          g.shadowColor = e.color;
          g.shadowBlur = e.s * 0.7;
          g.fillStyle = e.color;
          g.beginPath();
          g.ellipse(x, e.y, e.s * 0.3, ry, 0, 0, 7);
          g.fill();
          g.shadowBlur = 0;
          g.fillStyle = '#120a30';
          g.beginPath();
          g.ellipse(x + (e.to ?? 0) * e.s * 0.1, e.y, e.s * 0.1, ry * 0.74, 0, 0, 7);
          g.fill();
          if (e.cross) {
            g.strokeStyle = '#120a30';
            g.lineWidth = e.s * 0.2;
            g.beginPath();
            g.moveTo(x - s * -e.s * 0.34, e.y - e.s * 0.44);
            g.lineTo(x - s * e.s * 0.34, e.y - e.s * 0.18);
            g.stroke();
          }
        }
        g.globalAlpha = 1;
      }
      if (e.ring) {
        g.lineCap = 'round';
        g.strokeStyle = 'rgba(30,14,70,.6)';
        g.lineWidth = 11;
        g.beginPath();
        g.arc(e.x, e.y, r * 0.66 * (e.wide ?? 1), 0, 7);
        g.stroke();
        g.strokeStyle = '#ffd34d';
        g.lineWidth = 7;
        g.beginPath();
        g.arc(e.x, e.y, r * 0.66 * (e.wide ?? 1), -Math.PI / 2, -Math.PI / 2 + Math.min(1, e.ring) * Math.PI * 2);
        g.stroke();
      }
    }
  }
  done() {
    this.c.remove();
  }
}
/** the sound of being nearly there */
export const warmTick = (k: number) => {
  sfx('coinTick', { pitch: 0.8 + k * 0.9, gain: 0.35 });
  haptic('light');
};
