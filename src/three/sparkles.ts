/** Lightweight sprite particles: twinkling stars, soft puffs, hearts and confetti. */
import * as THREE from 'three';

export type Kind = 'star' | 'puff' | 'heart' | 'dot' | 'confetti' | 'note' | 'bubble' | 'petal' | 'feather';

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
  } else if (kind === 'note') {
    // two quavers under one beam
    g.fillStyle = '#ffffff';
    for (const [x, y] of [
      [18, 48],
      [44, 42],
    ]) {
      g.beginPath();
      g.ellipse(x, y, 9.5, 7, -0.4, 0, Math.PI * 2);
      g.fill();
    }
    g.fillRect(23, 14, 5, 34);
    g.fillRect(49, 8, 5, 34);
    g.beginPath();
    g.moveTo(23, 12);
    g.lineTo(54, 5);
    g.lineTo(54, 17);
    g.lineTo(23, 24);
    g.fill();
  } else if (kind === 'bubble') {
    const grd = g.createRadialGradient(32, 32, 8, 32, 32, 27);
    grd.addColorStop(0, 'rgba(255,255,255,0.08)');
    grd.addColorStop(0.8, 'rgba(225,245,255,0.3)');
    grd.addColorStop(0.93, 'rgba(255,255,255,0.95)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    g.ellipse(22, 21, 6, 3.500, -0.7, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 'petal') {
    const grd = g.createLinearGradient(16, 8, 48, 56);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(1, 'rgba(255,255,255,0.72)');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(32, 58);
    g.bezierCurveTo(6, 42, 12, 12, 32, 6);
    g.bezierCurveTo(52, 12, 58, 42, 32, 58);
    g.fill();
  } else if (kind === 'feather') {
    g.strokeStyle = '#ffffff';
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const y = 12 + i * 5;
      const w = 6 + Math.sin((i / 8) * Math.PI) * 12;
      g.lineWidth = 5;
      g.globalAlpha = 0.9;
      g.beginPath();
      g.moveTo(32, y + 4);
      g.lineTo(32 - w, y - 3);
      g.moveTo(32, y + 4);
      g.lineTo(32 + w, y - 3);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.strokeStyle = '#ffe9f3';
    g.lineWidth = 2.500;
    g.beginPath();
    g.moveTo(32, 8);
    g.lineTo(32, 60);
    g.stroke();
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

/** the most particles of one kind at the same time (more would only be a white cloud) */
const MAX = 240;
/** numbers per particle: position 3, size 2, turn 1, colour 3, opacity 1 */
const STRIDE = 10;

const VERTEX = /* glsl */ `
attribute vec3 at;
attribute vec3 shape;
attribute vec4 tint;
varying vec2 vAt;
varying vec4 vTint;
void main() {
  vAt = uv;
  vTint = tint;
  vec4 p = modelViewMatrix * vec4( at, 1.0 );
  vec2 q = position.xy * shape.xy;
  float c = cos( shape.z );
  float s = sin( shape.z );
  p.xy += vec2( c * q.x - s * q.y, s * q.x + c * q.y );
  gl_Position = projectionMatrix * p;
}
`;
const FRAGMENT = /* glsl */ `
uniform sampler2D map;
varying vec2 vAt;
varying vec4 vTint;
void main() {
  gl_FragColor = texture2D( map, vAt ) * vTint;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

interface P {
  p: THREE.Vector3;
  v: THREE.Vector3;
  life: number;
  max: number;
  size: number;
  spin: number;
  turn: number;
  grav: number;
  r: number;
  g: number;
  b: number;
}

/** All particles of one kind: one draw call, however many there are. */
class Swarm {
  readonly mesh: THREE.Mesh;
  readonly live: P[] = [];
  private data = new Float32Array(MAX * STRIDE);
  private buffer = new THREE.InstancedInterleavedBuffer(this.data, STRIDE);
  private geo = new THREE.InstancedBufferGeometry();

  constructor(
    readonly kind: Kind,
    onTop: boolean,
  ) {
    const g = this.geo;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('at', new THREE.InterleavedBufferAttribute(this.buffer, 3, 0));
    g.setAttribute('shape', new THREE.InterleavedBufferAttribute(this.buffer, 3, 3));
    g.setAttribute('tint', new THREE.InterleavedBufferAttribute(this.buffer, 4, 6));
    g.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex(kind) } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: !onTop,
      blending: kind === 'star' || kind === 'dot' ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.renderOrder = 20;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.name = 'sparkles';
    // a tap must go straight through
    this.mesh.raycast = () => {};
  }

  update(dt: number) {
    const { live, data } = this;
    if (!live.length) {
      this.mesh.visible = false;
      return;
    }
    const drag = 1 - 1.6 * dt;
    let n = 0;
    for (const p of live) {
      p.life += dt;
      if (p.life >= p.max) continue;
      const u = p.life / p.max;
      p.v.y -= p.grav * dt;
      p.v.multiplyScalar(drag);
      p.p.addScaledVector(p.v, dt);
      p.turn += p.spin * dt;
      const grow = p.size * Math.min(1, u * 6);
      let w = grow;
      let h = grow;
      if (this.kind === 'confetti') {
        // paper flutters: it flips (width) and drifts sideways as it falls
        w *= 0.25 + Math.abs(Math.cos(p.life * 9 + p.spin * 3)) * 0.75;
        p.p.x += Math.sin(p.life * 4 + p.spin) * dt * 0.35;
      } else if (this.kind === 'petal' || this.kind === 'feather') {
        // rocks from side to side on its way down
        w *= 0.45 + Math.abs(Math.cos(p.life * 3.500 + p.spin * 2)) * 0.55;
        p.p.x += Math.sin(p.life * 3 + p.spin) * dt * 0.5;
      } else if (this.kind === 'note') {
        p.turn = Math.sin(p.life * 5 + p.spin) * 0.3;
      } else {
        w *= this.kind === 'star' ? 0.75 + Math.sin(p.life * 30) * 0.25 : this.kind === 'puff' ? 1 + u * 1.2 : 1;
        h = w;
      }
      const k = n * STRIDE;
      data[k] = p.p.x;
      data[k + 1] = p.p.y;
      data[k + 2] = p.p.z;
      data[k + 3] = w;
      data[k + 4] = h;
      data[k + 5] = p.turn;
      data[k + 6] = p.r;
      data[k + 7] = p.g;
      data[k + 8] = p.b;
      data[k + 9] = u > 0.6 ? Math.max(0, 1 - (u - 0.6) / 0.4) : 1;
      live[n++] = p;
    }
    live.length = n;
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, n * STRIDE);
    this.buffer.needsUpdate = true;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.geo.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

const tint = new THREE.Color();

export class Sparkles {
  private swarms = new Map<string, Swarm>();

  constructor(
    private parent: THREE.Object3D,
    also: Kind[] = [],
  ) {
    // made right away, so that the first burst does not have to wait for its shader
    for (const k of ['star', 'puff', 'heart', 'dot', 'confetti', ...also] as Kind[]) this.swarm(k, false);
  }

  private swarm(kind: Kind, onTop: boolean) {
    const key = kind + onTop;
    let s = this.swarms.get(key);
    if (!s) {
      this.swarms.set(key, (s = new Swarm(kind, onTop)));
      this.parent.add(s.mesh);
    }
    return s;
  }

  /** is there anything to see? */
  get busy() {
    for (const s of this.swarms.values()) if (s.live.length) return true;
    return false;
  }

  burst(kind: Kind, at: THREE.Vector3, o: BurstOpts = {}) {
    const palette = o.colors ?? (kind === 'confetti' && !o.color ? CONFETTI : null);
    const { live } = this.swarm(kind, !!o.onTop);
    const n = Math.min(o.n ?? 10, MAX - live.length);
    const sp = o.spread ?? 0.3;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (o.speed ?? 1) * (0.4 + Math.random() * 0.8);
      tint.set(palette ? palette[Math.floor(Math.random() * palette.length)] : (o.color ?? '#ffffff'));
      live.push({
        p: new THREE.Vector3(at.x + (Math.random() - 0.5) * sp, at.y + (Math.random() - 0.2) * sp * 0.6, at.z + (Math.random() - 0.5) * sp),
        v: new THREE.Vector3(Math.cos(ang) * spd, (o.up ?? 1.2) * (0.5 + Math.random()), Math.sin(ang) * spd),
        life: 0,
        max: (o.life ?? 0.9) * (0.7 + Math.random() * 0.6),
        size: (o.size ?? 0.16) * (0.6 + Math.random() * 0.8),
        spin: (Math.random() - 0.5) * 4,
        turn: 0,
        grav: o.gravity ?? 1.4,
        r: tint.r,
        g: tint.g,
        b: tint.b,
      });
    }
  }

  update(dt: number) {
    for (const s of this.swarms.values()) s.update(dt);
  }

  clear() {
    for (const s of this.swarms.values()) s.dispose();
    this.swarms.clear();
  }
}
