/** What moves outside: falling snow, and on the last evening of the year bangs of colour in the distance. */
import * as THREE from 'three';
import { sfx } from '../core/feedback';
import { mulberry32 } from '../core/util';

const TAU = Math.PI * 2;

export const canvasTexture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

let flakes: THREE.CanvasTexture | null = null;
/** flakes in front of the view; it tiles, so it can fall for ever */
const flakeTexture = () => {
  if (flakes) return flakes;
  flakes = canvasTexture(256, 256, (g) => {
    const r = mulberry32(12);
    for (let i = 0; i < 46; i++) {
      const s = 1.6 + r() * r() * 5;
      const [x, y] = [r() * 256, r() * 256];
      for (const dx of [-256, 0, 256])
        for (const dy of [-256, 0, 256]) {
          const k = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s);
          k.addColorStop(0, 'rgba(255,255,255,0.95)');
          k.addColorStop(0.5, 'rgba(255,255,255,0.75)');
          k.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = k;
          g.fillRect(x + dx - s, y + dy - s, s * 2, s * 2);
        }
    }
  });
  flakes.wrapS = flakes.wrapT = THREE.RepeatWrapping;
  return flakes;
};
let glowTex: THREE.CanvasTexture | null = null;
export const softDot = () =>
  (glowTex ??= canvasTexture(64, 64, (g) => {
    const k = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    k.addColorStop(0, 'rgba(255,255,255,1)');
    k.addColorStop(0.4, 'rgba(255,255,255,0.8)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, 64, 64);
  }));

/** one falling curtain of flakes; two of them at their own speed look deep */
export class SnowPane {
  readonly mesh = new THREE.Group();
  private mats: THREE.MeshBasicMaterial[] = [];
  constructor(geo: THREE.BufferGeometry, tile: number) {
    for (const [k, s] of [
      [0, 1],
      [1, 0.6],
    ]) {
      const map = flakeTexture().clone();
      map.repeat.set(tile * s, tile * s * 1.2);
      const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: k ? 0.95 : 0.75, toneMapped: false });
      this.mats.push(mat);
      const m = new THREE.Mesh(geo, mat);
      m.position.z = 0.004 + k * 0.003;
      m.renderOrder = 2 + k;
      this.mesh.add(m);
    }
  }
  update(t: number) {
    this.mats.forEach((m, i) => m.map!.offset.set(Math.sin(t * 0.3 + i * 2) * 0.05 + t * 0.012 * (i ? 1 : -1), t * (i ? 0.13 : 0.075)));
  }
  dispose() {
    for (const m of this.mats) {
      m.map!.dispose();
      m.dispose();
    }
  }
}

let bang: THREE.CanvasTexture | null = null;
const bangTexture = () =>
  (bang ??= canvasTexture(256, 256, (g) => {
    const r = mulberry32(3);
    for (let i = 0; i < 150; i++) {
      const a = r() * TAU;
      const d = 26 + Math.sqrt(r()) * 92;
      const s = 2 + r() * 4.5;
      const [x, y] = [128 + Math.cos(a) * d, 128 + Math.sin(a) * d];
      g.strokeStyle = 'rgba(255,255,255,0.22)';
      g.lineWidth = s * 0.6;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * d * 0.62, 128 + Math.sin(a) * d * 0.62);
      g.lineTo(x, y);
      g.stroke();
      const k = g.createRadialGradient(x, y, 0, x, y, s * 1.6);
      k.addColorStop(0, 'rgba(255,255,255,1)');
      k.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = k;
      g.fillRect(x - s * 2, y - s * 2, s * 4, s * 4);
    }
  }));
const BANGS = ['#ff8fc4', '#ffd86b', '#8fd4ff', '#a8f0c8', '#c9a8ff', '#ffb27a'];

/** the neighbours have fireworks too: far away, behind the glass */
export class FarFire {
  readonly mesh: THREE.Mesh;
  private mat = new THREE.MeshBasicMaterial({ map: bangTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 });
  private wait = Math.random() * 3;
  private age = 9;
  private size = 1;
  constructor(private w: number, private h: number, private loud = 1) {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
  }
  update(dt: number) {
    this.wait -= dt;
    this.age += dt;
    if (this.wait <= 0) {
      this.wait = 1.4 + Math.random() * 3.6;
      this.age = 0;
      this.size = Math.min(this.w, this.h) * (0.34 + Math.random() * 0.24);
      const room = [this.w - this.size, this.h - this.size];
      this.mesh.position.set((Math.random() - 0.5) * room[0], (Math.random() * 0.62 - 0.12) * room[1], 0.003);
      this.mat.color.set(BANGS[Math.floor(Math.random() * BANGS.length)]);
      sfx('farBang', { pitch: 0.8 + Math.random() * 0.5, gain: 0.35 * this.loud, minGap: 500 });
    }
    const u = this.age / 1.5;
    this.mesh.visible = u < 1;
    if (u >= 1) return;
    this.mesh.scale.setScalar(this.size * (0.25 + 0.75 * (1 - Math.pow(1 - Math.min(1, u * 1.7), 3))));
    this.mat.opacity = Math.min(1, u * 14) * (1 - u) * (1 - u) * 1.5;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}
