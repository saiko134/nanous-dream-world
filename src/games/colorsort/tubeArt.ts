/**
 * Draws the glass tubes of Color Sort and what is in them: sand, pearls or
 * syrup, or something that behaves like one of those (materials.ts). Everything that does not change is painted once into a little picture;
 * only a tube that is being poured is drawn anew for every frame.
 *
 * All sizes hang on one number: w, how wide a tube is on the screen.
 * A tube stands on 0,0 and goes up (so y is negative).
 */
import { COLORS, colorIn, signPath, type SortColor } from './palette';
import { KIND, type Material } from './materials';
import { mulberry32 } from '../../core/util';

export interface Seg {
  /** colour, and how many units of it */
  c: number;
  n: number;
  /** 1 = still a secret, 0 = seen */
  hid: number;
  /** pearls: height above its own place, speed, and how squashed it is */
  dy?: number;
  v?: number;
  sq?: number;
}
export interface TubeState {
  cap: number;
  only: number;
  /** Dudley's mixing cup: a tube with ears and a handle */
  cup?: boolean;
  segs: Seg[];
  /** how much the surface leans (tan), inside the tube */
  slope: number;
  /** 0..1: how high the little heap under the stream is */
  heap: number;
  /** 0..1: how much the surface ripples, and where in the ripple we are */
  ripple: number;
  phase: number;
  /** makes the edges of the sand different in every tube */
  seed: number;
  /** pearls on their way up or down: colour and height above the floor */
  loose?: { c: number; y: number; sq: number }[];
}
interface Pic {
  img: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const INK = '#3a2659';
const TAU = Math.PI * 2;
const FONT = "'Baloo 2', 'Trebuchet MS', system-ui, sans-serif";

export class TubeArt {
  readonly ri: number;
  readonly ro: number;
  readonly floor: number;
  readonly cell: number;
  readonly neck: number;
  private pics = new Map<string, Pic>();
  private fills = new Map<number, CanvasPattern>();
  private paths = new Map<string, Path2D>();

  constructor(
    readonly material: Material,
    readonly w: number,
    readonly dpr: number,
    readonly signs = false,
  ) {
    this.ri = w * 0.4;
    this.ro = w * 0.5;
    this.floor = w * 0.1;
    this.cell = w * (this.kind === 'pearl' ? 0.8 : 0.74);
    this.neck = w * (this.kind === 'pearl' ? 0.3 : 0.38);
  }

  get kind() {
    return KIND[this.material];
  }
  private color(k: number): SortColor {
    return colorIn(this.material, k);
  }
  /** from the floor inside to the edge */
  depth = (cap: number) => cap * this.cell + this.neck;
  height = (cap: number) => this.floor + this.depth(cap);
  static heightOf = (material: Material, cap: number) => (KIND[material] === 'pearl' ? 0.8 * cap + 0.4 : 0.74 * cap + 0.48);

  /* ---------------- how a leaning tube is filled ---------------- */

  /** height of the surface in the middle, when it leans by m and holds as much as f upright */
  level(f: number, m: number) {
    const lean = Math.abs(m) * this.ri;
    return lean <= f ? f : Math.sqrt(4 * this.ri * Math.max(0, f) * Math.abs(m)) - lean;
  }
  /** the lean at which it starts to run over the edge */
  spill(f: number, cap: number) {
    const L = this.depth(cap);
    return f >= L / 2 ? (L - f) / this.ri : Math.min(24, (L * L) / (4 * this.ri * Math.max(0.01, f)));
  }

  /* ---------------- little pictures ---------------- */

  private pic(key: string, x: number, y: number, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): Pic {
    let p = this.pics.get(key);
    if (!p) {
      const img = document.createElement('canvas');
      img.width = Math.ceil(w * this.dpr);
      img.height = Math.ceil(h * this.dpr);
      const c = img.getContext('2d')!;
      c.scale(this.dpr, this.dpr);
      c.translate(-x, -y);
      draw(c);
      this.pics.set(key, (p = { img, x, y, w: img.width / this.dpr, h: img.height / this.dpr }));
    }
    return p;
  }
  stamp(c: CanvasRenderingContext2D, p: Pic, x = 0, y = 0) {
    c.drawImage(p.img, p.x + x, p.y + y, p.w, p.h);
  }

  private tube(kind: 'in' | 'out', cap: number) {
    const key = kind + cap;
    let p = this.paths.get(key);
    if (!p) {
      p = new Path2D();
      const r = kind === 'in' ? this.ri : this.ro;
      const low = kind === 'in' ? -this.floor : 0;
      const top = -this.height(cap);
      p.moveTo(-r, top);
      p.lineTo(-r, low - r);
      p.arc(0, low - r, r, Math.PI, 0, true);
      p.lineTo(r, top);
      p.closePath();
      this.paths.set(key, p);
    }
    return p;
  }

  back(cap: number, only: number) {
    const { w, ro } = this;
    const H = this.height(cap);
    return this.pic(`back${cap}/${only}`, -w * 0.7, -H - w * 0.2, w * 1.4, H + w * 0.3, (c) => {
      const g = c.createLinearGradient(-ro, 0, ro, 0);
      g.addColorStop(0, 'rgba(96,70,150,.34)');
      g.addColorStop(0.28, 'rgba(255,255,255,.34)');
      g.addColorStop(0.7, 'rgba(255,255,255,.2)');
      g.addColorStop(1, 'rgba(96,70,150,.36)');
      c.fillStyle = g;
      c.fill(this.tube('out', cap));
      if (only >= 0) {
        c.globalAlpha = 0.24;
        c.fillStyle = this.color(only).base;
        c.fill(this.tube('in', cap));
        c.globalAlpha = 1;
      }
      // the far edge of the mouth
      c.fillStyle = 'rgba(70,45,120,.3)';
      c.beginPath();
      c.ellipse(0, -H, ro * 0.98, w * 0.1, 0, 0, TAU);
      c.fill();
    });
  }

  front(cap: number) {
    const { w, ro, ri } = this;
    const H = this.height(cap);
    return this.pic(`front${cap}`, -w * 0.7, -H - w * 0.2, w * 1.4, H + w * 0.3, (c) => {
      const wall = new Path2D(this.tube('out', cap));
      wall.addPath(this.tube('in', cap));
      const g = c.createLinearGradient(-ro, 0, ro, 0);
      g.addColorStop(0, 'rgba(255,255,255,.82)');
      g.addColorStop(0.5, 'rgba(240,232,255,.5)');
      g.addColorStop(1, 'rgba(214,200,255,.72)');
      c.fillStyle = g;
      c.fill(wall, 'evenodd');
      // round glass: darker towards both sides
      const s = c.createLinearGradient(-ri, 0, ri, 0);
      s.addColorStop(0, 'rgba(58,30,100,.34)');
      s.addColorStop(0.2, 'rgba(58,30,100,0)');
      s.addColorStop(0.74, 'rgba(58,30,100,0)');
      s.addColorStop(1, 'rgba(58,30,100,.3)');
      c.fillStyle = s;
      c.fill(this.tube('in', cap));
      // light from the left
      const bar = (x: number, y0: number, y1: number, b: number, a: number) => {
        const l = c.createLinearGradient(0, y0, 0, y1);
        l.addColorStop(0, `rgba(255,255,255,${a})`);
        l.addColorStop(0.7, `rgba(255,255,255,${a * 0.75})`);
        l.addColorStop(1, `rgba(255,255,255,${a * 0.35})`);
        c.fillStyle = l;
        c.beginPath();
        c.roundRect(x - b / 2, y0, b, y1 - y0, b / 2);
        c.fill();
      };
      const low = -this.floor - ri * 0.95;
      bar(-ri * 0.58, -H + w * 0.3, low - w * 0.24, w * 0.115, 0.78);
      bar(-ri * 0.56, low - w * 0.12, low + w * 0.05, w * 0.11, 0.62);
      bar(ri * 0.68, -H + w * 0.3, low - w * 0.05, w * 0.05, 0.46);
      c.strokeStyle = 'rgba(255,255,255,.62)';
      c.lineWidth = w * 0.045;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, -ro, ro * 0.7, 0.5, 1.35);
      c.stroke();
      // the outline
      c.strokeStyle = INK;
      c.globalAlpha = 0.78;
      c.lineWidth = Math.max(1.2, w * 0.045);
      c.stroke(this.tube('out', cap));
      c.globalAlpha = 1;
      // the rolled edge
      const lip = c.createLinearGradient(0, -H - w * 0.1, 0, -H + w * 0.08);
      lip.addColorStop(0, '#ffffff');
      lip.addColorStop(0.55, '#efe7ff');
      lip.addColorStop(1, '#c4b2ee');
      c.fillStyle = lip;
      c.beginPath();
      c.roundRect(-w * 0.58, -H - w * 0.085, w * 1.16, w * 0.17, w * 0.085);
      c.fill();
      c.globalAlpha = 0.78;
      c.stroke();
      c.globalAlpha = 0.9;
      c.fillStyle = '#fff';
      c.beginPath();
      c.roundRect(-w * 0.44, -H - w * 0.05, w * 0.34, w * 0.045, w * 0.03);
      c.fill();
    });
  }

  /** a soft light around a tube that can take the colour */
  halo(cap: number) {
    const { w } = this;
    const H = this.height(cap);
    return this.pic(`halo${cap}`, -w * 1.05, -H - w * 0.6, w * 2.1, H + w * 1.1, (c) => {
      c.shadowColor = 'rgba(255,214,92,1)';
      c.shadowBlur = w * 0.34 * this.dpr;
      c.strokeStyle = 'rgba(255,240,180,.95)';
      c.lineWidth = w * 0.13;
      for (let i = 0; i < 2; i++) c.stroke(this.tube('out', cap));
    });
  }
  shadow() {
    const { w } = this;
    return this.pic('shadow', -w * 0.75, -w * 0.18, w * 1.5, w * 0.36, (c) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.7);
      g.addColorStop(0, 'rgba(50,20,70,.5)');
      g.addColorStop(1, 'rgba(50,20,70,0)');
      c.fillStyle = g;
      c.scale(1, 0.24);
      c.fillRect(-w, -w, w * 2, w * 2);
    });
  }
  /** the place where one more tube can stand */
  ghost(cap: number) {
    const { w } = this;
    const H = this.height(cap);
    return this.pic(`ghost${cap}`, -w * 0.7, -H - w * 0.2, w * 1.4, H + w * 0.3, (c) => {
      c.fillStyle = 'rgba(255,255,255,.26)';
      c.fill(this.tube('out', cap));
      c.setLineDash([w * 0.16, w * 0.13]);
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(80,40,120,.32)';
      c.lineWidth = w * 0.1;
      c.stroke(this.tube('out', cap));
      c.strokeStyle = '#fff';
      c.lineWidth = w * 0.06;
      c.stroke(this.tube('out', cap));
      c.setLineDash([]);
      const y = -H * 0.5;
      c.fillStyle = '#ff7fae';
      c.strokeStyle = '#fff';
      c.lineWidth = w * 0.07;
      c.beginPath();
      c.arc(0, y, w * 0.3, 0, TAU);
      c.fill();
      c.stroke();
      c.lineWidth = w * 0.1;
      c.beginPath();
      c.moveTo(-w * 0.14, y);
      c.lineTo(w * 0.14, y);
      c.moveTo(0, y - w * 0.14);
      c.lineTo(0, y + w * 0.14);
      c.stroke();
    });
  }

  /** a finished tube is closed with a little Dudley */
  cork() {
    const { w } = this;
    return this.pic('cork', -w * 0.62, -w * 0.78, w * 1.24, w * 1.02, (c) => {
      const line = Math.max(1, w * 0.04);
      // the stopper inside the glass
      c.fillStyle = '#d99a5b';
      c.strokeStyle = INK;
      c.lineWidth = line;
      c.beginPath();
      c.roundRect(-w * 0.35, -w * 0.08, w * 0.7, w * 0.27, w * 0.07);
      c.fill();
      c.globalAlpha = 0.6;
      c.stroke();
      c.globalAlpha = 1;
      const ear = (s: number) => {
        c.beginPath();
        c.moveTo(s * w * 0.46, -w * 0.3);
        c.quadraticCurveTo(s * w * 0.5, -w * 0.7, s * w * 0.41, -w * 0.73);
        c.quadraticCurveTo(s * w * 0.2, -w * 0.62, s * w * 0.1, -w * 0.5);
        c.closePath();
      };
      c.fillStyle = '#2f2740';
      c.strokeStyle = '#17111f';
      for (const s of [-1, 1]) {
        ear(s);
        c.fill();
        c.stroke();
        c.save();
        c.translate(s * w * 0.09, -w * 0.12);
        c.scale(0.68, 0.72);
        ear(s);
        c.restore();
        c.fillStyle = '#ff9fc0';
        c.fill();
        c.fillStyle = '#2f2740';
      }
      const g = c.createRadialGradient(-w * 0.16, -w * 0.46, w * 0.04, 0, -w * 0.24, w * 0.56);
      g.addColorStop(0, '#62557f');
      g.addColorStop(0.5, '#352c49');
      g.addColorStop(1, '#231b32');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(0, -w * 0.26, w * 0.52, w * 0.31, 0, 0, TAU);
      c.fill();
      c.stroke();
      // a happy face
      c.strokeStyle = '#ffe27a';
      c.lineWidth = w * 0.05;
      c.lineCap = 'round';
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(s * w * 0.21, -w * 0.24, w * 0.08, Math.PI * 1.12, Math.PI * 1.88);
        c.stroke();
        c.fillStyle = 'rgba(255,130,170,.75)';
        c.beginPath();
        c.ellipse(s * w * 0.34, -w * 0.165, w * 0.06, w * 0.036, 0, 0, TAU);
        c.fill();
      }
      c.fillStyle = '#ff9fc0';
      c.beginPath();
      c.ellipse(0, -w * 0.2, w * 0.04, w * 0.028, 0, 0, TAU);
      c.fill();
      c.strokeStyle = '#ff9fc0';
      c.lineWidth = w * 0.026;
      c.beginPath();
      c.arc(-w * 0.045, -w * 0.165, w * 0.045, 0.1, Math.PI * 0.95);
      c.moveTo(w * 0.09, -w * 0.165);
      c.arc(w * 0.045, -w * 0.165, w * 0.045, 0.1, Math.PI * 0.95);
      c.stroke();
    });
  }

  /** a tube that only takes one colour wears a bow of it */
  bow(only: number) {
    const { w } = this;
    const k = this.color(only);
    return this.pic(`bow${only}`, -w * 0.72, -w * 0.32, w * 1.44, w * 0.8, (c) => {
      c.strokeStyle = INK;
      c.lineJoin = 'round';
      c.lineWidth = Math.max(1, w * 0.04);
      const g = c.createLinearGradient(0, -w * 0.25, 0, w * 0.3);
      g.addColorStop(0, k.hi);
      g.addColorStop(0.5, k.base);
      g.addColorStop(1, k.lo);
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(-w * 0.54, -w * 0.09, w * 1.08, w * 0.2, w * 0.06);
      c.fill();
      c.stroke();
      for (const s of [-1, 1]) {
        // tails, then loops
        c.beginPath();
        c.moveTo(s * w * 0.03, w * 0.04);
        c.lineTo(s * w * 0.12, w * 0.44);
        c.lineTo(s * w * 0.21, w * 0.34);
        c.lineTo(s * w * 0.33, w * 0.38);
        c.closePath();
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(0, w * 0.01);
        c.bezierCurveTo(s * w * 0.2, -w * 0.34, s * w * 0.52, -w * 0.3, s * w * 0.48, 0);
        c.bezierCurveTo(s * w * 0.5, w * 0.28, s * w * 0.2, w * 0.28, 0, w * 0.01);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,.5)';
        c.beginPath();
        c.ellipse(s * w * 0.31, -w * 0.12, w * 0.09, w * 0.035, s * 0.3, 0, TAU);
        c.fill();
        c.fillStyle = g;
      }
      c.beginPath();
      c.roundRect(-w * 0.12, -w * 0.12, w * 0.24, w * 0.26, w * 0.08);
      c.fill();
      c.stroke();
    });
  }

  /** asleep: a nightcap, closed eyes, and how many finished tubes it is waiting for */
  sleeper(cap: number, left: number) {
    const { w } = this;
    const H = this.height(cap);
    return this.pic(`sleep${cap}/${left}`, -w * 0.95, -H - w * 0.95, w * 1.9, H + w * 1.1, (c) => {
      c.globalAlpha = 0.34;
      c.fillStyle = '#4b3a86';
      c.fill(this.tube('out', cap));
      c.globalAlpha = 1;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const y = -H * 0.6;
      c.strokeStyle = '#fff';
      c.lineWidth = w * 0.055;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(s * w * 0.17, y, w * 0.09, 0.2, Math.PI - 0.2);
        c.stroke();
      }
      c.beginPath();
      c.arc(0, y + w * 0.2, w * 0.045, 0, TAU);
      c.stroke();
      // the number, with a tiny stopper
      const by = -H * 0.24;
      c.fillStyle = '#fffaf1';
      c.strokeStyle = INK;
      c.lineWidth = Math.max(1, w * 0.04);
      c.beginPath();
      c.roundRect(-w * 0.44, by - w * 0.23, w * 0.88, w * 0.46, w * 0.2);
      c.fill();
      c.stroke();
      c.fillStyle = '#6a3fae';
      c.font = `800 ${w * 0.4}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(left), w * 0.2, by + w * 0.03);
      const k = this.cork();
      c.drawImage(k.img, -w * 0.42, by - w * 0.22, w * 0.5, (w * 0.5 * k.h) / k.w);
      // the cap
      const g = c.createLinearGradient(-w * 0.5, 0, w * 0.6, 0);
      g.addColorStop(0, '#9d7bf0');
      g.addColorStop(1, '#6a48c4');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-w * 0.52, -H - w * 0.06);
      c.bezierCurveTo(-w * 0.42, -H - w * 0.9, w * 0.42, -H - w * 0.96, w * 0.72, -H - w * 0.26);
      c.bezierCurveTo(w * 0.5, -H - w * 0.46, w * 0.5, -H - w * 0.3, w * 0.52, -H - w * 0.06);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#ffe27a';
      for (const [sx, sy, r] of [[-0.2, -0.36, 0.08], [0.12, -0.5, 0.065], [0.24, -0.24, 0.06]]) {
        c.save();
        c.translate(sx * w, -H + sy * w);
        signPath(c, 'star', r * w);
        c.fill();
        c.restore();
      }
      c.fillStyle = '#fff';
      c.beginPath();
      c.roundRect(-w * 0.6, -H - w * 0.16, w * 1.2, w * 0.24, w * 0.12);
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(w * 0.74, -H - w * 0.2, w * 0.13, 0, TAU);
      c.fill();
      c.stroke();
    });
  }

  /** the handle of the mixing cup, behind the glass */
  private handle(cap: number) {
    const { w } = this;
    const H = this.height(cap);
    return this.pic(`handle${cap}`, w * 0.3, -H - w * 0.1, w * 0.62, H + w * 0.1, (c) => {
      const p = new Path2D();
      p.ellipse(w * 0.46, -H * 0.5, w * 0.27, H * 0.27, 0, 0, TAU);
      c.lineWidth = w * 0.2;
      c.strokeStyle = INK;
      c.stroke(p);
      c.lineWidth = w * 0.13;
      const g = c.createLinearGradient(0, -H * 0.8, 0, -H * 0.2);
      g.addColorStop(0, '#6b5c8c');
      g.addColorStop(1, '#2b2140');
      c.strokeStyle = g;
      c.stroke(p);
      c.lineWidth = w * 0.03;
      c.strokeStyle = 'rgba(255,255,255,.4)';
      c.beginPath();
      c.ellipse(w * 0.48, -H * 0.5, w * 0.27, H * 0.27, 0, -1.1, 0.2);
      c.stroke();
    });
  }
  /** its rim with two ears, and a paw on the glass */
  private mug(cap: number) {
    const { w } = this;
    const H = this.height(cap);
    return this.pic(`mug${cap}`, -w * 0.7, -H - w * 0.62, w * 1.4, H + w * 0.7, (c) => {
      c.lineJoin = c.lineCap = 'round';
      const g = c.createLinearGradient(0, -H - w * 0.5, 0, -H + w * 0.1);
      g.addColorStop(0, '#6b5c8c');
      g.addColorStop(1, '#2b2140');
      for (const s of [-1, 1]) {
        c.fillStyle = g;
        c.strokeStyle = INK;
        c.lineWidth = Math.max(1, w * 0.045);
        c.beginPath();
        c.moveTo(s * w * 0.6, -H);
        c.quadraticCurveTo(s * w * 0.62, -H - w * 0.42, s * w * 0.5, -H - w * 0.48);
        c.quadraticCurveTo(s * w * 0.28, -H - w * 0.36, s * w * 0.18, -H);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = '#ff9fc0';
        c.beginPath();
        c.moveTo(s * w * 0.52, -H - w * 0.06);
        c.quadraticCurveTo(s * w * 0.54, -H - w * 0.3, s * w * 0.48, -H - w * 0.35);
        c.quadraticCurveTo(s * w * 0.36, -H - w * 0.26, s * w * 0.29, -H - w * 0.06);
        c.closePath();
        c.fill();
      }
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(-w * 0.6, -H - w * 0.1, w * 1.2, w * 0.22, w * 0.11);
      c.fill();
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,.4)';
      c.beginPath();
      c.roundRect(-w * 0.46, -H - w * 0.055, w * 0.4, w * 0.05, w * 0.03);
      c.fill();
      // the paw
      const y = -this.floor - w * 0.34;
      c.fillStyle = 'rgba(255,255,255,.88)';
      c.strokeStyle = 'rgba(58,38,89,.55)';
      c.lineWidth = Math.max(0.8, w * 0.025);
      const paw = new Path2D();
      paw.ellipse(0, y + w * 0.06, w * 0.13, w * 0.1, 0, 0, TAU);
      for (const [dx, dy] of [[-0.15, -0.05], [-0.055, -0.13], [0.055, -0.13], [0.15, -0.05]]) {
        paw.moveTo((dx + 0.045) * w, y + dy * w);
        paw.arc(dx * w, y + dy * w, w * 0.045, 0, TAU);
      }
      c.stroke(paw);
      c.fill(paw);
    });
  }

  /** a black paw that shows where to tap */
  paw() {
    const { w } = this;
    return this.pic('paw', -w * 0.5, -w * 0.12, w, w * 1.5, (c) => {
      c.strokeStyle = '#fff';
      c.lineWidth = w * 0.12;
      c.lineJoin = 'round';
      const body = new Path2D();
      body.roundRect(-w * 0.26, w * 0.3, w * 0.52, w * 0.98, w * 0.24);
      const toes: [number, number, number][] = [[-0.25, 0.26, 0.13], [-0.09, 0.13, 0.14], [0.09, 0.13, 0.14], [0.25, 0.26, 0.13]];
      const pad = new Path2D();
      for (const [x, y, r] of toes) {
        pad.moveTo((x + r) * w, y * w);
        pad.arc(x * w, y * w, r * w, 0, TAU);
      }
      pad.moveTo(w * 0.33, w * 0.42);
      pad.ellipse(0, w * 0.42, w * 0.33, w * 0.28, 0, 0, TAU);
      c.stroke(body);
      c.stroke(pad);
      c.fillStyle = '#2f2740';
      c.fill(body);
      c.fill(pad);
      c.fillStyle = '#ff9fc0';
      for (const [x, y] of toes) {
        c.beginPath();
        c.ellipse(x * w, y * w, w * 0.06, w * 0.075, 0, 0, TAU);
        c.fill();
      }
      c.beginPath();
      c.ellipse(0, w * 0.44, w * 0.16, w * 0.13, 0, 0, TAU);
      c.fill();
    });
  }

  /** sparkle, for reveals and finished tubes */
  spark() {
    const r = this.w * 0.24;
    return this.pic('spark', -r, -r, r * 2, r * 2, (c) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(255,255,255,.9)');
      g.addColorStop(0.3, 'rgba(255,246,200,.35)');
      g.addColorStop(1, 'rgba(255,240,180,0)');
      c.fillStyle = g;
      c.fillRect(-r, -r, r * 2, r * 2);
      c.fillStyle = '#fff';
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const q = i % 2 ? r * 0.16 : r * 0.95;
        c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      c.fill();
    });
  }

  pearl(k: number) {
    const r = this.ri * 0.985;
    const m = r * 1.08;
    return this.pic(`pearl${k}`, -m, -m, m * 2, m * 2, (c) => {
      const col = k < 0 ? { hi: '#a292cc', base: '#6d5b9c', lo: '#3f3168' } : this.color(k);
      if (this.material !== 'pearl') {
        BEADS[this.material as keyof typeof BEADS]?.(c, r, col, k);
        if (k < 0) this.question(c, 0, r * 0.06, r * 1.25);
        else if (this.signs) this.sign(c, k, 0, r * 0.05, r * 0.42);
        return;
      }
      const g = c.createRadialGradient(-r * 0.32, -r * 0.4, r * 0.06, 0, 0, r * 1.04);
      g.addColorStop(0, col.hi);
      g.addColorStop(0.42, col.base);
      g.addColorStop(0.86, col.lo);
      g.addColorStop(1, col.lo);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.fill();
      // light that comes back from below
      const b = c.createRadialGradient(r * 0.22, r * 0.62, 0, r * 0.22, r * 0.62, r * 0.62);
      b.addColorStop(0, 'rgba(255,255,255,.42)');
      b.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = b;
      c.beginPath();
      c.arc(0, 0, r * 0.93, 0, TAU);
      c.fill();
      if (k < 0) this.question(c, 0, r * 0.06, r * 1.25);
      else if (this.signs) this.sign(c, k, 0, r * 0.05, r * 0.42);
      c.fillStyle = 'rgba(255,255,255,.92)';
      c.beginPath();
      c.ellipse(-r * 0.36, -r * 0.5, r * 0.25, r * 0.15, -0.6, 0, TAU);
      c.fill();
      c.beginPath();
      c.arc(-r * 0.64, -r * 0.16, r * 0.07, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(48,24,78,.45)';
      c.lineWidth = Math.max(0.8, r * 0.06);
      c.beginPath();
      c.arc(0, 0, r - c.lineWidth / 2, 0, TAU);
      c.stroke();
    });
  }

  /** Dudley would like this colour */
  star() {
    const r = this.w * 0.17;
    return this.pic('star', -r * 1.4, -r * 1.4, r * 2.8, r * 2.8, (c) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const q = i % 2 ? r * 0.52 : r;
        c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      c.closePath();
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(90,40,10,.8)';
      c.lineWidth = r * 0.52;
      c.stroke();
      c.strokeStyle = '#fff';
      c.lineWidth = r * 0.24;
      c.stroke();
      const g = c.createLinearGradient(0, -r, 0, r);
      g.addColorStop(0, '#fff3a6');
      g.addColorStop(0.5, '#ffd23f');
      g.addColorStop(1, '#ff9e1b');
      c.fillStyle = g;
      c.fill();
    });
  }

  /** … and this one not: a face with its tongue out */
  yuck() {
    const r = this.w * 0.17;
    return this.pic('yuck', -r * 1.4, -r * 1.4, r * 2.8, r * 2.8, (c) => {
      c.beginPath();
      c.arc(0, 0, r * 1.08, 0, TAU);
      c.lineWidth = r * 0.42;
      c.strokeStyle = 'rgba(40,60,20,.8)';
      c.stroke();
      c.lineWidth = r * 0.2;
      c.strokeStyle = '#fff';
      c.stroke();
      const g = c.createLinearGradient(0, -r, 0, r);
      g.addColorStop(0, '#d6f29a');
      g.addColorStop(1, '#8cc63f');
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = '#33521a';
      c.lineCap = 'round';
      c.lineWidth = r * 0.17;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(s * r * 0.62, -r * 0.42);
        c.lineTo(s * r * 0.26, -r * 0.2);
        c.lineTo(s * r * 0.62, -r * 0.04);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(-r * 0.46, r * 0.36);
      c.quadraticCurveTo(0, r * 0.16, r * 0.46, r * 0.36);
      c.stroke();
      c.fillStyle = '#ff6f91';
      c.beginPath();
      c.ellipse(r * 0.12, r * 0.52, r * 0.2, r * 0.3, 0, 0, TAU);
      c.fill();
    });
  }

  private question(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
    c.font = `800 ${size}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(40,22,74,.75)';
    c.lineWidth = size * 0.16;
    c.strokeText('?', x, y);
    c.fillStyle = '#fff';
    c.fillText('?', x, y);
  }
  private sign(c: CanvasRenderingContext2D, k: number, x: number, y: number, r: number) {
    c.save();
    c.translate(x, y);
    signPath(c, COLORS[k].sign, r);
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(40,20,70,.55)';
    c.lineWidth = r * 0.34;
    c.stroke();
    c.fillStyle = '#fff';
    c.fill('evenodd');
    c.restore();
  }

  /* ---------------- sand and syrup ---------------- */

  /** what a colour looks like in this material (-1: a secret) */
  private fill(c: CanvasRenderingContext2D, k: number): CanvasPattern {
    let p = this.fills.get(k);
    if (p) return p;
    const col = k < 0 ? { hi: '#8d7cbc', base: '#5f4e90', lo: '#42336c' } : this.color(k);
    const w = this.ri * 2 + 4;
    const h = Math.ceil(this.cell * 3.7);
    const img = document.createElement('canvas');
    img.width = Math.ceil(w * this.dpr);
    img.height = Math.ceil(h * this.dpr);
    const g = img.getContext('2d')!;
    g.scale(this.dpr, this.dpr);
    const shade = g.createLinearGradient(0, 0, w, 0);
    if (this.kind === 'sand') {
      g.fillStyle = col.base;
      g.fillRect(0, 0, w, h);
      g.drawImage(grains(), 0, 0, w * 1.05, h, 0, 0, w, h);
      // a few grains in the light and dark shade of the colour itself
      const r = mulberry32(k * 97 + 5);
      const s = Math.max(1, this.w * 0.03);
      for (let i = 0; i < 150; i++) {
        g.fillStyle = i % 3 ? col.hi : col.lo;
        g.globalAlpha = 0.35 + r() * 0.55;
        const x = r() * w;
        const y = r() * h;
        g.beginPath();
        g.arc(x, y, s * (0.5 + r() * 0.5), 0, TAU);
        g.fill();
        // the pattern repeats downwards: what sticks out returns at the top
        if (y > h - s) {
          g.beginPath();
          g.arc(x, y - h, s * 0.7, 0, TAU);
          g.fill();
        }
      }
      g.globalAlpha = 1;
      if (this.material === 'glitter') {
        // flakes that catch the light, each in its own direction
        for (let i = 0; i < 64; i++) {
          const x = r() * w;
          const q = this.w * (i % 9 === 0 ? 0.085 : 0.02 + r() * 0.03);
          const y = q + r() * (h - q * 2);
          g.fillStyle = i % 9 === 0 ? '#fff' : ['#ffffff', '#fff3b8', col.hi, '#ffd9f4', '#d9f4ff'][i % 5];
          g.globalAlpha = i % 9 === 0 ? 0.95 : 0.6 + r() * 0.4;
          g.beginPath();
          for (let n = 0; n < 8; n++) {
            const a = (n * Math.PI) / 4 + i;
            const e = n % 2 ? q * (i % 9 === 0 ? 0.2 : 0.55) : q;
            g.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e);
          }
          g.fill();
        }
        g.globalAlpha = 1;
      }
      shade.addColorStop(0, 'rgba(40,10,60,.3)');
      shade.addColorStop(0.24, 'rgba(255,255,255,.1)');
      shade.addColorStop(0.5, 'rgba(255,255,255,0)');
      shade.addColorStop(1, 'rgba(40,10,60,.28)');
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
    } else {
      const glow = this.material === 'glow';
      shade.addColorStop(0, glow ? col.base : col.lo);
      shade.addColorStop(0.2, col.base);
      shade.addColorStop(0.36, col.hi);
      if (glow) shade.addColorStop(0.5, '#fffdf0');
      shade.addColorStop(glow ? 0.66 : 0.56, glow ? col.hi : col.base);
      shade.addColorStop(0.8, col.base);
      shade.addColorStop(1, glow ? col.base : col.lo);
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
      const r = mulberry32(k * 61 + 11);
      const fizz = this.material === 'fizz';
      for (let i = 0; i < (glow ? 7 : fizz ? 46 : 13); i++) {
        const q = this.w * (fizz ? 0.014 + r() ** 2 * 0.06 : 0.018 + r() * 0.035);
        const x = w * (0.16 + r() * 0.68);
        const y = q + r() * (h - q * 2);
        g.fillStyle = glow ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.28)';
        g.beginPath();
        g.arc(x, y, q, 0, TAU);
        g.fill();
        if (fizz) {
          g.strokeStyle = 'rgba(255,255,255,.75)';
          g.lineWidth = Math.max(0.5, this.w * 0.012);
          g.stroke();
        }
        g.fillStyle = 'rgba(255,255,255,.7)';
        g.beginPath();
        g.arc(x - q * 0.3, y - q * 0.3, q * 0.35, 0, TAU);
        g.fill();
      }
    }
    p = c.createPattern(img, 'repeat')!;
    p.setTransform(new DOMMatrix([1 / this.dpr, 0, 0, 1 / this.dpr, -this.ri - 2, 0]));
    this.fills.set(k, p);
    return p;
  }

  /** the line along the top of a layer that ends at height f; hands out points from left to right */
  private edge(t: TubeState, f: number, top: boolean, add: (x: number, y: number) => void) {
    const { ri, w } = this;
    const mid = this.level(f, t.slope);
    const sand = this.kind === 'sand';
    const n = 10;
    const p = t.seed * 1.7 + Math.round(f / this.cell) * 2.3;
    // near the top edge of the tube there is no room for a bump
    const room = Math.min(1, Math.max(0, (this.depth(t.cap) - f) / (w * 0.3)));
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1;
      let y = mid + t.slope * u * ri;
      if (sand) {
        y += (Math.sin(u * 2.6 + p) * 0.028 + Math.sin(u * 5.3 + p * 2.1) * 0.014) * w * room;
        if (top) y += (t.heap * 0.34 + 0.05) * w * (0.46 - Math.sqrt(u * u + 0.02)) * room;
      } else if (top && t.ripple > 0.01) y += Math.sin(u * 5 + t.phase) * t.ripple * w * 0.055 * room;
      add(u * ri * 1.04, -this.floor - y);
    }
  }

  private layers(c: CanvasRenderingContext2D, t: TubeState) {
    const { ri, w } = this;
    c.save();
    c.clip(this.tube('in', t.cap));
    let f = 0;
    const tops = t.segs.map((s) => (f += s.n * this.cell));
    for (let k = t.segs.length - 1; k >= 0; k--) {
      const s = t.segs[k];
      const last = k === t.segs.length - 1;
      const path = new Path2D();
      const pts: number[] = [];
      this.edge(t, tops[k], last, (x, y) => pts.push(x, y));
      path.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) path.lineTo(pts[i], pts[i + 1]);
      path.lineTo(ri * 1.04, 0);
      path.lineTo(-ri * 1.04, 0);
      path.closePath();
      if (s.hid < 1) {
        c.fillStyle = this.fill(c, s.c);
        c.fill(path);
      }
      if (s.hid > 0) {
        c.globalAlpha = s.hid;
        c.fillStyle = this.fill(c, -1);
        c.fill(path);
        c.globalAlpha = 1;
      }
      const above = t.segs[k + 1];
      if (above && above.c === s.c && above.hid < 0.5 && s.hid < 0.5) continue;
      // the edge catches the light
      c.beginPath();
      c.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      if (this.kind === 'syrup') {
        // you look a little down on it: a lens of lighter colour
        for (let i = pts.length - 2; i >= 0; i -= 2) c.lineTo(pts[i], pts[i + 1] - (last ? 0.13 : 0.06) * w * Math.sqrt(Math.max(0, 1 - (pts[i] / ri) ** 2)));
        c.closePath();
        c.fillStyle = s.hid > 0.5 ? '#9f8fd0' : this.color(s.c).hi;
        c.globalAlpha = last ? 1 : 0.55;
        c.fill();
        // a head of foam
        if (last && this.material === 'fizz' && s.hid < 0.5) {
          c.globalAlpha = 0.9;
          c.fillStyle = '#fff';
          c.beginPath();
          for (let i = 0; i < pts.length; i += 2) {
            const q = w * (0.055 + 0.03 * Math.abs(Math.sin(i * 1.9 + t.seed)));
            c.moveTo(pts[i] + q, pts[i + 1]);
            c.arc(pts[i], pts[i + 1] - q * 0.2, q, 0, TAU);
          }
          c.fill();
        }
      } else {
        c.strokeStyle = s.hid > 0.5 ? '#a596d4' : this.color(s.c).hi;
        c.globalAlpha = last ? 0.9 : 0.5;
        c.lineWidth = w * (last ? 0.05 : 0.035);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    // question marks and signs, one per unit
    f = 0;
    for (const s of t.segs) {
      const base = f;
      f += s.n * this.cell;
      if (s.hid > 0.05) {
        c.globalAlpha = s.hid;
        this.question(c, 0, -this.floor - this.level(base + this.cell * 0.5, t.slope) + w * 0.03, w * 0.5);
        c.globalAlpha = 1;
      }
      if (this.signs && s.hid < 0.5) for (let i = 0; i + 0.6 < s.n; i++) this.sign(c, s.c, 0, -this.floor - this.level(base + (i + 0.5) * this.cell, t.slope), w * 0.15);
    }
    c.restore();
  }

  private beads(c: CanvasRenderingContext2D, t: TubeState) {
    const { cell } = this;
    const put = (k: number, y: number, sq: number, alpha = 1) => {
      const p = this.pearl(k);
      const sx = 1 + sq * 0.1;
      const sy = 1 - sq * 0.2;
      c.globalAlpha = alpha;
      // squashed against what it lies on
      c.drawImage(p.img, p.x * sx, -this.floor - y - cell / 2 + cell * (1 - sy) * 0.5 + p.y * sy, p.w * sx, p.h * sy);
    };
    t.segs.forEach((s, i) => {
      const y = i * cell + (s.dy ?? 0);
      if (s.hid < 1) put(s.c, y, s.sq ?? 0);
      if (s.hid > 0) put(-1, y, s.sq ?? 0, s.hid);
    });
    for (const l of t.loose ?? []) put(l.c, l.y, l.sq);
    c.globalAlpha = 1;
  }

  /** the whole tube, standing on 0,0; `inside` draws what is just falling into it */
  paint(c: CanvasRenderingContext2D, t: TubeState, inside?: (c: CanvasRenderingContext2D) => void) {
    if (t.cup) this.stamp(c, this.handle(t.cap));
    this.stamp(c, this.back(t.cap, t.only));
    inside?.(c);
    if (this.kind === 'pearl') this.beads(c, t);
    else if (t.segs.length) this.layers(c, t);
    this.stamp(c, this.front(t.cap));
    if (t.cup) this.stamp(c, this.mug(t.cap));
    if (t.only >= 0) this.stamp(c, this.bow(t.only), 0, -this.height(t.cap) + this.w * 0.34);
  }

  /** a band of light that slides over a finished tube (k from 0 to 1) */
  sweep(c: CanvasRenderingContext2D, cap: number, k: number) {
    const { w } = this;
    const H = this.height(cap);
    c.save();
    c.clip(this.tube('out', cap));
    const y = -H * 1.2 + k * H * 1.4;
    c.globalAlpha = 0.85;
    const p = this.pic('sweep', -w * 0.6, -w * 0.75, w * 1.2, w * 1.5, (g) => {
      const l = g.createLinearGradient(-w * 0.2, -w * 0.5, w * 0.2, w * 0.5);
      l.addColorStop(0, 'rgba(255,255,255,0)');
      l.addColorStop(0.5, 'rgba(255,255,255,.95)');
      l.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = l;
      g.fillRect(-w, -w, w * 2, w * 2);
    });
    this.stamp(c, p, 0, y);
    c.restore();
  }
}

type Tone = { hi: string; base: string; lo: string };
/** light from the upper left on a round thing, and its outline */
function roundOff(c: CanvasRenderingContext2D, r: number, shine = 1) {
  const g = c.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
  g.addColorStop(0, `rgba(255,255,255,${0.4 * shine})`);
  g.addColorStop(0.4, 'rgba(255,255,255,0)');
  g.addColorStop(0.72, 'rgba(50,10,80,0)');
  g.addColorStop(1, 'rgba(50,10,80,.36)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(48,24,78,.5)';
  c.lineWidth = Math.max(0.8, r * 0.06);
  c.beginPath();
  c.arc(0, 0, r - c.lineWidth / 2, 0, TAU);
  c.stroke();
}
/** what hops from tube to tube when it is not a pearl; all of them fit in a circle of r */
const BEADS = {
  candy(c: CanvasRenderingContext2D, r: number, t: Tone, k: number) {
    c.fillStyle = k === 11 ? t.base : '#fffaf3';
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fill();
    // a swirl of six arms
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, t.hi);
    g.addColorStop(0.5, t.base);
    g.addColorStop(1, t.lo);
    c.fillStyle = k === 11 ? t.lo : g;
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      const at = (u: number, q: number): [number, number] => [Math.cos(a + u) * q * r, Math.sin(a + u) * q * r];
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(...at(-0.55, 0.6), ...at(0, 1));
      c.arc(0, 0, r, a, a + 0.72);
      c.quadraticCurveTo(...at(0.2, 0.62), 0, 0);
      c.fill();
    }
    roundOff(c, r);
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath();
    c.ellipse(-r * 0.36, -r * 0.55, r * 0.22, r * 0.11, -0.6, 0, TAU);
    c.fill();
  },
  donut(c: CanvasRenderingContext2D, r: number, t: Tone, k: number) {
    const ring = (outer: (a: number) => number, hole: number, color: string | CanvasGradient) => {
      c.fillStyle = color;
      c.beginPath();
      for (let i = 0; i <= 40; i++) c.lineTo(Math.cos((i / 40) * TAU) * outer((i / 40) * TAU), Math.sin((i / 40) * TAU) * outer((i / 40) * TAU));
      c.closePath();
      c.moveTo(hole, 0);
      c.arc(0, 0, hole, 0, TAU, true);
      c.fill();
    };
    ring(() => r, r * 0.2, '#e2a860');
    const g = c.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, t.hi);
    g.addColorStop(0.4, t.base);
    g.addColorStop(1, t.lo);
    ring((a) => r * (0.87 + 0.05 * Math.sin(a * 7 + k)), r * 0.27, g);
    c.fillStyle = 'rgba(70,30,20,.45)';
    c.beginPath();
    c.arc(0, 0, r * 0.2, 0, TAU);
    c.fill();
    // sprinkles
    const colors = k === 11 ? ['#ff7fae', '#4bb0ff', '#ffd92e'] : ['#ffffff', '#fff29a', k === 9 ? '#c2417f' : '#ffd0ef'];
    c.lineCap = 'round';
    c.lineWidth = r * 0.1;
    if (k >= 0)
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4;
        const q = r * (0.42 + ((i * 0.37) % 1) * 0.32);
        c.strokeStyle = colors[i % 3];
        c.beginPath();
        c.moveTo(Math.cos(a) * q, Math.sin(a) * q);
        c.lineTo(Math.cos(a) * q + Math.cos(i * 1.7) * r * 0.12, Math.sin(a) * q + Math.sin(i * 1.7) * r * 0.12);
        c.stroke();
      }
    c.strokeStyle = 'rgba(255,255,255,.7)';
    c.lineWidth = r * 0.09;
    c.beginPath();
    c.arc(0, 0, r * 0.68, Math.PI * 1.12, Math.PI * 1.42);
    c.stroke();
    c.strokeStyle = 'rgba(90,40,20,.6)';
    c.lineWidth = Math.max(0.8, r * 0.055);
    c.beginPath();
    c.arc(0, 0, r - c.lineWidth / 2, 0, TAU);
    c.stroke();
  },
  wool(c: CanvasRenderingContext2D, r: number, t: Tone, k: number) {
    c.fillStyle = t.base;
    c.beginPath();
    c.arc(0, 0, r * 0.96, 0, TAU);
    c.fill();
    c.save();
    c.beginPath();
    c.arc(0, 0, r * 0.97, 0, TAU);
    c.clip();
    c.lineCap = 'round';
    // three bundles of thread, wound over each other
    for (const [turn, from, to] of [[0.5 + k, -1, 1], [2.2 + k, -1, 0.35], [-0.7 + k, -0.35, 1]] as const) {
      c.save();
      c.rotate(turn);
      for (let u = from; u <= to; u += 0.17) {
        for (const [color, dx, width] of [[t.lo, 0.05, 0.17], [u * 7 - Math.floor(u * 7) > 0.5 ? t.hi : t.base, 0, 0.11]] as const) {
          c.strokeStyle = color;
          c.lineWidth = r * width;
          c.beginPath();
          c.moveTo((u + dx) * r, -r * 1.05);
          c.quadraticCurveTo((u * 1.5 + dx) * r, 0, (u + dx) * r, r * 1.05);
          c.stroke();
        }
      }
      c.restore();
    }
    c.restore();
    roundOff(c, r * 0.99, 0.8);
  },
  jewel(c: CanvasRenderingContext2D, r: number, t: Tone, k: number) {
    const at = (i: number, q: number): [number, number] => [Math.cos(((i + 0.5) * TAU) / 8) * r * q, Math.sin(((i + 0.5) * TAU) / 8) * r * q];
    const tones = [t.lo, t.lo, t.base, t.base, t.hi, t.hi, t.base, t.lo];
    c.lineJoin = 'round';
    for (let i = 0; i < 8; i++) {
      // the girdle, then the slanted side
      c.fillStyle = tones[i];
      c.beginPath();
      c.moveTo(...at(i, 1));
      c.lineTo(...at(i + 1, 1));
      c.lineTo(...at(i + 1, 0.56));
      c.lineTo(...at(i, 0.56));
      c.closePath();
      c.fill();
      c.globalAlpha = 0.35;
      c.fillStyle = i % 2 ? '#fff' : t.lo;
      c.beginPath();
      c.moveTo(...at(i, 1));
      c.lineTo(...at(i + 1, 1));
      c.lineTo((at(i, 0.56)[0] + at(i + 1, 0.56)[0]) / 2, (at(i, 0.56)[1] + at(i + 1, 0.56)[1]) / 2);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
    }
    const g = c.createLinearGradient(-r * 0.4, -r * 0.5, r * 0.4, r * 0.5);
    g.addColorStop(0, k === 11 ? '#fff' : t.hi);
    g.addColorStop(0.55, t.base);
    g.addColorStop(1, t.hi);
    c.fillStyle = g;
    c.beginPath();
    for (let i = 0; i < 8; i++) c.lineTo(...at(i, 0.56));
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)';
    c.lineWidth = Math.max(0.6, r * 0.04);
    c.stroke();
    c.strokeStyle = 'rgba(48,24,78,.6)';
    c.lineWidth = Math.max(0.8, r * 0.07);
    c.beginPath();
    for (let i = 0; i < 8; i++) c.lineTo(...at(i, 0.97));
    c.closePath();
    c.stroke();
    // a glint
    c.fillStyle = '#fff';
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const q = i % 2 ? r * 0.06 : r * 0.28;
      c.lineTo(-r * 0.42 + Math.cos(a) * q, -r * 0.46 + Math.sin(a) * q);
    }
    c.fill();
  },
};

/** fine light and dark grains, shared by all colours of sand */
let grainTile: HTMLCanvasElement | null = null;
function grains() {
  if (grainTile) return grainTile;
  const W = 96;
  const H = 320;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const d = g.createImageData(W, H);
  const r = mulberry32(4711);
  for (let i = 0; i < W * H; i++) {
    const v = r();
    const light = v > 0.5;
    d.data[i * 4] = light ? 255 : 60;
    d.data[i * 4 + 1] = light ? 250 : 20;
    d.data[i * 4 + 2] = light ? 235 : 70;
    d.data[i * 4 + 3] = Math.abs(v - 0.5) ** 1.6 * 2 * (light ? 150 : 105);
  }
  g.putImageData(d, 0, 0);
  return (grainTile = cv);
}
