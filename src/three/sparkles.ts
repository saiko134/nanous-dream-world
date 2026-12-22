/** Lightweight sprite particles: twinkling stars, soft puffs, hearts and confetti. */
import * as THREE from 'three';

type Kind = 'star' | 'puff' | 'heart' | 'dot' | 'confetti';

/** Party colours for confetti (picked per piece unless `color` is given). */
export const CONFETTI = ['#ff8fb8', '#ffd36e', '#8fd8ff', '#b99bff', '#8fe3b8', '#ffb38a', '#ffffff'];

const texCache = new Map<Kind, THREE.Texture>();

function tex(kind: Kind): THREE.Texture {
  const hit = texCache.get(kind);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  if (kind === 'star') {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.25, 'rgba(255,246,210,0.9)');
    grd.addColorStop(1, 'rgba(255,220,240,0)');
    g.fillStyle = grd;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 6 : 30;
      const a = (i / 8) * Math.PI * 2;
      g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
    }
    g.fill();
  } else if (kind === 'puff') {
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)');
    grd.addColorStop(0.6, 'rgba(255,240,248,0.6)');
    grd.addColorStop(1, 'rgba(255,230,245,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  } else if (kind === 'heart') {
    g.fillStyle = '#ff7fae';
    g.beginPath();
    g.moveTo(32, 54);
    g.bezierCurveTo(4, 34, 10, 8, 32, 22);
    g.bezierCurveTo(54, 8, 60, 34, 32, 54);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.beginPath();
    g.ellipse(22, 24, 5, 3, -0.6, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 'confetti') {
    // a small rounded paper strip with a soft fold shading
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(16, 6, 32, 52, 7);
    g.fill();
    const sh = g.createLinearGradient(16, 0, 48, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0.16)');
    sh.addColorStop(0.5, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.1)');
    g.fillStyle = sh;
    g.fill();
  } else {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(kind, t);
  return t;
}

interface P {
  s: THREE.Sprite;
  v: THREE.Vector3;
  life: number;
  max: number;
  size: number;
  spin: number;
  kind: Kind;
  grav: number;
}

export interface BurstOpts {
  n?: number;
  color?: THREE.ColorRepresentation;
  /** a colour per particle, picked at random */
  colors?: THREE.ColorRepresentation[];
  spread?: number;
  speed?: number;
  size?: number;
  life?: number;
  up?: number;
  gravity?: number;
  onTop?: boolean;
}

export class Sparkles {
  private live: P[] = [];
  constructor(private parent: THREE.Object3D) {}

  burst(kind: Kind, at: THREE.Vector3, o: BurstOpts = {}) {
    const n = o.n ?? 10;
    const palette = o.colors ?? (kind === 'confetti' && !o.color ? CONFETTI : null);
    for (let i = 0; i < n; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex(kind),
        color: palette ? palette[Math.floor(Math.random() * palette.length)] : (o.color ?? '#ffffff'),
        transparent: true,
        depthWrite: false,
        depthTest: !o.onTop,
        blending: kind === 'star' || kind === 'dot' ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const s = new THREE.Sprite(mat);
      s.renderOrder = 20;
      const sp = o.spread ?? 0.3;
      s.position.set(at.x + (Math.random() - 0.5) * sp, at.y + (Math.random() - 0.2) * sp * 0.6, at.z + (Math.random() - 0.5) * sp);
      const ang = Math.random() * Math.PI * 2;
      const spd = (o.speed ?? 1) * (0.4 + Math.random() * 0.8);
      const v = new THREE.Vector3(Math.cos(ang) * spd, (o.up ?? 1.2) * (0.5 + Math.random()), Math.sin(ang) * spd);
      const size = (o.size ?? 0.16) * (0.6 + Math.random() * 0.8);
      s.scale.setScalar(0.001);
      this.parent.add(s);
      this.live.push({ s, v, life: 0, max: (o.life ?? 0.9) * (0.7 + Math.random() * 0.6), size, spin: (Math.random() - 0.5) * 4, kind, grav: o.gravity ?? 1.4 });
    }
  }

  update(dt: number) {
    for (const p of this.live) {
      p.life += dt;
      const u = p.life / p.max;
      p.v.y -= p.grav * dt;
      p.v.multiplyScalar(1 - 1.6 * dt);
      p.s.position.addScaledVector(p.v, dt);
      const grow = Math.min(1, u * 6);
      const fade = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1;
      const tw = p.kind === 'star' ? 0.75 + Math.sin(p.life * 30) * 0.25 : 1;
      if (p.kind === 'confetti') {
        // paper flutters: it flips (width) and drifts sideways as it falls
        const flip = Math.cos(p.life * 9 + p.spin * 3);
        p.s.scale.set(Math.max(0.001, p.size * grow * (0.25 + Math.abs(flip) * 0.75)), Math.max(0.001, p.size * grow), 1);
        p.s.position.x += Math.sin(p.life * 4 + p.spin) * dt * 0.35;
      } else p.s.scale.setScalar(Math.max(0.001, p.size * grow * tw * (p.kind === 'puff' ? 1 + u * 1.2 : 1)));
      (p.s.material as THREE.SpriteMaterial).opacity = Math.max(0, fade);
      (p.s.material as THREE.SpriteMaterial).rotation += p.spin * dt;
    }
    const dead = this.live.filter((p) => p.life >= p.max);
    if (dead.length) {
      for (const p of dead) {
        p.s.removeFromParent();
        p.s.material.dispose();
      }
      this.live = this.live.filter((p) => p.life < p.max);
    }
  }

  clear() {
    for (const p of this.live) {
      p.s.removeFromParent();
      p.s.material.dispose();
    }
    this.live = [];
  }
}
