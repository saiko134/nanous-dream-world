/**
 * Little emotive particles around the cat (hearts, sparkles, Zzz, "!") plus
 * the cat's own voice. Sprites are pooled and drawn from tiny canvas textures.
 */
import * as THREE from 'three';
import { audio } from '../core/audio/engine';
import { drawStar } from './textures';

type Kind = 'heart' | 'sparkle' | 'zzz' | 'exclaim';

const texCache = new Map<Kind, THREE.Texture>();

function tex(kind: Kind): THREE.Texture {
  let t = texCache.get(kind);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  if (kind === 'heart') {
    g.translate(64, 70);
    const grd = g.createLinearGradient(0, -40, 0, 40);
    grd.addColorStop(0, '#ffc4dc');
    grd.addColorStop(1, '#ef5a8f');
    g.fillStyle = grd;
    g.strokeStyle = '#a8336a';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, 38);
    g.bezierCurveTo(-10, 28, -50, 6, -50, -16);
    g.bezierCurveTo(-50, -40, -18, -50, 0, -26);
    g.bezierCurveTo(18, -50, 50, -40, 50, -16);
    g.bezierCurveTo(50, 6, 10, 28, 0, 38);
    g.fill();
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.beginPath();
    g.ellipse(-24, -22, 10, 6, -0.6, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 'sparkle') {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 60);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.25, 'rgba(255,240,190,0.9)');
    grd.addColorStop(1, 'rgba(255,214,128,0)');
    g.fillStyle = grd;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 62 : 16;
      g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    g.fill();
  } else if (kind === 'zzz') {
    g.font = '900 88px "Baloo 2", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 10;
    g.strokeStyle = '#4a3a8c';
    g.strokeText('z', 64, 66);
    g.fillStyle = '#e9e1ff';
    g.fillText('z', 64, 66);
  } else {
    g.fillStyle = '#ffe39a';
    drawStar(g, 64, 64, 58, 30, '#ffe39a', 6);
    g.font = '900 80px "Baloo 2", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#7a1834';
    g.fillText('!', 64, 70);
  }
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(kind, t);
  return t;
}

interface P {
  s: THREE.Sprite;
  life: number;
  max: number;
  v: THREE.Vector3;
  size: number;
  kind: Kind;
}

export class CatFX {
  private parent: THREE.Object3D;
  private live: P[] = [];
  /** set false to silence (e.g. in snapshots) */
  voice = true;

  constructor(parent: THREE.Object3D) {
    this.parent = parent;
  }

  burst(kind: Kind, n: number) {
    for (let i = 0; i < n; i++) {
      const mat = new THREE.SpriteMaterial({ map: tex(kind), transparent: true, depthWrite: false, depthTest: kind !== 'sparkle' });
      const s = new THREE.Sprite(mat);
      s.renderOrder = 10;
      const size = kind === 'sparkle' ? 0.18 + Math.random() * 0.22 : kind === 'zzz' ? 0.32 : kind === 'exclaim' ? 0.5 : 0.3;
      s.scale.setScalar(0.01);
      const start =
        kind === 'zzz'
          ? new THREE.Vector3(0.45, 1.2, 0.5)
          : kind === 'exclaim'
            ? new THREE.Vector3(0.55, 2.35, 0.2)
            : new THREE.Vector3((Math.random() - 0.5) * 0.9, 1.4 + Math.random() * 0.9, 0.3 + Math.random() * 0.4);
      s.position.copy(start);
      const v =
        kind === 'sparkle'
          ? new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 2)
          : kind === 'zzz'
            ? new THREE.Vector3(0.25, 0.45, 0)
            : kind === 'exclaim'
              ? new THREE.Vector3(0, 0.2, 0)
              : new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.7 + Math.random() * 0.3, 0);
      this.parent.add(s);
      this.live.push({ s, life: 0, max: kind === 'sparkle' ? 0.9 : kind === 'exclaim' ? 0.7 : 1.6, v, size, kind });
    }
  }

  sound(name: 'meow' | 'purr', pitch = 1) {
    if (!this.voice) return;
    audio.play(name, { pitch });
  }

  update(dt: number) {
    for (const p of this.live) {
      p.life += dt;
      const u = p.life / p.max;
      p.s.position.addScaledVector(p.v, dt);
      if (p.kind === 'sparkle') p.v.y -= dt * 3;
      if (p.kind === 'heart' || p.kind === 'zzz') p.s.position.x += Math.sin(p.life * 5) * dt * 0.2;
      const pop = u < 0.15 ? u / 0.15 : 1;
      const sc = p.size * (p.kind === 'sparkle' ? 1 - u : 1) * (0.6 + 0.4 * pop) * (p.kind === 'exclaim' ? 1 + Math.sin(u * 12) * 0.08 : 1);
      p.s.scale.setScalar(Math.max(0.001, sc));
      (p.s.material as THREE.SpriteMaterial).opacity = u > 0.7 ? (1 - u) / 0.3 : 1;
      (p.s.material as THREE.SpriteMaterial).rotation = p.kind === 'sparkle' ? p.life * 3 : Math.sin(p.life * 3) * 0.2;
    }
    const dead = this.live.filter((p) => p.life >= p.max);
    for (const p of dead) {
      p.s.removeFromParent();
      p.s.material.dispose();
    }
    if (dead.length) this.live = this.live.filter((p) => p.life < p.max);
  }

  dispose() {
    for (const p of this.live) {
      p.s.removeFromParent();
      p.s.material.dispose();
    }
    this.live = [];
  }
}
