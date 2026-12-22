/**
 * The stage of the Doomsday pass: a torn-off rock floating in front of a
 * churning portal, with crystals, drifting rubble and lightning. Everything
 * that glows takes one colour, so each reward gets its own weather (`tint`).
 */
import * as THREE from 'three';
import { contactShadow } from '../three/builder';
import { mulberry32 } from '../core/util';
import type { EnvBuild } from './environments';

/** pushes every corner of a shape about, the same corner always the same way */
function jag(g: THREE.BufferGeometry, by: number, keepTop = -Infinity, seed = 1) {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n = (k: number) => {
      const s = Math.sin(Math.round(x * 40) * 12.9898 + Math.round(y * 40) * 78.233 + Math.round(z * 40) * 37.719 + k * 11.13 + seed * 5.7) * 43758.5453;
      return (s - Math.floor(s) - 0.5) * 2;
    };
    p.setXYZ(i, x + n(1) * by, y >= keepTop ? y : y + n(2) * by, z + n(3) * by);
  }
  g.computeVertexNormals();
  return g;
}

/** cracks that run from the middle of the rock to its edge, glowing from below */
function crackTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  const rnd = mulberry32(77);
  const line = (x: number, y: number, a: number, len: number, w: number) => {
    const pts: [number, number][] = [[x, y]];
    let d = 0;
    while (d < len) {
      a += (rnd() - 0.5) * 0.95;
      const s = 12 + rnd() * 18;
      x += Math.cos(a) * s;
      y += Math.sin(a) * s;
      d += s;
      pts.push([x, y]);
      if (w > 2.6 && rnd() < 0.3) line(x, y, a + (rnd() < 0.5 ? 0.9 : -0.9), len * 0.32, w * 0.55);
    }
    for (const [lw, al] of [[w * 5, 0.1], [w * 2.6, 0.22], [w, 1]] as const) {
      g.globalAlpha = al;
      g.lineWidth = lw;
      g.beginPath();
      pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.stroke();
    }
  };
  g.strokeStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rnd() * 0.5;
    line(256 + Math.cos(a) * 60, 256 + Math.sin(a) * 60, a, 175, 4.2);
  }
  // nothing may stick out over the edge
  g.globalCompositeOperation = 'destination-in';
  g.globalAlpha = 1;
  const fade = g.createRadialGradient(256, 256, 60, 256, 256, 250);
  fade.addColorStop(0, 'rgba(0,0,0,0.5)');
  fade.addColorStop(0.35, '#000');
  fade.addColorStop(0.9, '#000');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

/** dark at the foot, burning towards the point, with a few pale flaws */
function crystalTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d')!;
  const up = g.createLinearGradient(0, 256, 0, 0);
  up.addColorStop(0, '#121018');
  up.addColorStop(0.4, '#4a4a55');
  up.addColorStop(0.75, '#c4c4cc');
  up.addColorStop(1, '#ffffff');
  g.fillStyle = up;
  g.fillRect(0, 0, 128, 256);
  const rnd = mulberry32(5);
  for (let i = 0; i < 16; i++) {
    const x = rnd() * 128;
    const y = rnd() * 256;
    g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.3)';
    g.lineWidth = 1 + rnd() * 3;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 50, y - 30 - rnd() * 70);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const PORTAL = {
  vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform float uT; uniform float uFlash; uniform vec3 uC; varying vec2 vP;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ return n(p)*0.55 + n(p*2.1+3.7)*0.3 + n(p*4.3+9.1)*0.15; }
    void main(){
      float r = length(vP);
      vec2 d = vP / max(r, 1e-3);
      // the edge licks outwards like flames
      float edge = r + (fbm(d*2.4 + vec2(uT*0.35, -uT*0.5)) - 0.5) * 0.24;
      float body = smoothstep(0.92, 0.72, edge);
      float glow = smoothstep(1.0, 0.62, r) * 0.5;
      if (body + glow < 0.004) discard;
      // the inside turns faster towards the middle
      float a = 2.6 * log(r + 0.12) - uT * 0.55;
      mat2 m = mat2(cos(a), -sin(a), sin(a), cos(a));
      vec2 q = m * vP;
      float s = fbm(q * vec2(3.2, 3.2) + 5.0);
      float arms = smoothstep(0.38, 0.78, s);
      float rim = smoothstep(0.55, 0.8, edge) * smoothstep(0.93, 0.78, edge);
      vec3 deep = uC * 0.055;
      vec3 col = mix(deep, uC * 0.9, arms * (0.35 + 0.65 * smoothstep(0.0, 0.7, r)));
      col += uC * rim * 1.15 + vec3(1.0) * rim * rim * 0.12;
      col += uC * smoothstep(0.34, 0.0, r) * 0.5;
      col *= 1.0 + uFlash * 1.6;
      gl_FragColor = vec4(mix(uC, col, body), max(body * 0.96, glow * 0.55 * (1.0 + uFlash)));
      #include <colorspace_fragment>
    }`,
};

const EMBER = {
  vertexShader: `
    attribute vec4 seed; uniform float uT; uniform float uPx; varying float vA;
    void main(){
      float u = fract(seed.x + uT * (0.05 + seed.y * 0.06));
      float a = seed.z * 6.283 + uT * (seed.y - 0.5) * 0.5;
      float r = 1.5 + seed.w * 1.5;
      vec3 p = vec3(cos(a) * r, -0.7 + u * 4.4, sin(a) * r * 0.75 - 0.3);
      p.x += sin(uT * 1.3 + seed.x * 40.0) * 0.12;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vA = sin(u * 3.1416) * (0.55 + 0.45 * sin(uT * 5.0 + seed.w * 50.0));
      gl_PointSize = uPx * (0.03 + seed.w * 0.045) / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform vec3 uC; varying float vA;
    void main(){
      float r = length(gl_PointCoord - 0.5);
      float a = smoothstep(0.5, 0.05, r) * vA;
      if (a < 0.01) discard;
      gl_FragColor = vec4(mix(uC, vec3(1.0), smoothstep(0.22, 0.0, r)), a);
      #include <colorspace_fragment>
    }`,
};

/** one jagged stroke of lightning as a flat ribbon, thinning towards its end */
function boltGeo(rnd: () => number, x: number, y: number, tx: number, ty: number) {
  const N = 11;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const j = i && i < N ? 0.16 : 0;
    const px = x + (tx - x) * u + (rnd() - 0.5) * 2 * j;
    const py = y + (ty - y) * u + (rnd() - 0.5) * j;
    const w = 0.03 * (1 - u * 0.75);
    pos.push(px - w, py - w * 0.4, 0, px + w, py + w * 0.4, 0);
    if (i) {
      const k = i * 2;
      idx.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

export function doom(): EnvBuild {
  const group = new THREE.Group();
  const rnd = mulberry32(3000);
  const tint = new THREE.Color('#44f889');
  const goal = tint.clone();

  /* ---- the rock ---- */
  const rock = new THREE.MeshStandardMaterial({ color: '#4b4760', roughness: 0.92, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: '#2d2a40', roughness: 0.95, flatShading: true });
  const top = new THREE.Mesh(jag(new THREE.CylinderGeometry(1.92, 1.72, 0.34, 13, 1).translate(0, -0.17, 0), 0.07, -0.01), rock);
  const under = new THREE.Mesh(jag(new THREE.ConeGeometry(1.78, 2.1, 12, 5).rotateX(Math.PI).translate(0, -1.35, 0), 0.13, 9, 2), dark);
  top.receiveShadow = true;
  group.add(top, under);
  const shadow = contactShadow(2.6, 2.6, 0.6);
  shadow.position.y = 0.007;
  group.add(shadow);
  const cracks = new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, toneMapped: false });
  const crack = new THREE.Mesh(new THREE.CircleGeometry(1.84, 40).rotateX(-Math.PI / 2), cracks);
  crack.position.y = 0.004;
  group.add(crack);

  /* ---- crystals grow out of the back edge ---- */
  const veins = crystalTexture();
  const crystal = new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 1, flatShading: true, map: veins, emissiveMap: veins, emissiveIntensity: 0.55 });
  const spikes: [number, number, number, number][] = [
    [-1.62, -0.35, 0.95, 0.3], [-1.32, -0.82, 1.45, 0.17], [-1.78, 0.12, 0.5, 0.42],
    [1.6, -0.42, 1.12, -0.28], [1.24, -0.92, 0.8, -0.14], [1.8, 0.1, 0.42, -0.46], [1.78, -0.05, 0.7, -0.38],
  ];
  const pts = (r: number, h: number) => [new THREE.Vector2(r * 0.62, -0.08), new THREE.Vector2(r, h * 0.6), new THREE.Vector2(r * 0.94, h * 0.72), new THREE.Vector2(0, h)];
  for (const [x, z, h, lean] of spikes) {
    // a cluster: one tall crystal and two that stayed small
    for (const [k, dx, dz, dl] of [[1, 0, 0, 0], [0.55, 0.17, 0.1, -0.34], [0.38, -0.15, 0.14, 0.36]] as const) {
      const g = new THREE.LatheGeometry(pts((0.09 + h * 0.055) * (0.55 + k * 0.45), h * k), 6);
      const m = new THREE.Mesh(g, crystal);
      m.position.set(x + dx, 0, z + dz);
      m.rotation.set(-0.12 + dz * 0.8, x * 3 + k * 5, lean + dl);
      m.castShadow = k === 1;
      group.add(m);
    }
  }

  /* ---- rubble hangs in the air ---- */
  const N = 13;
  const bits = new THREE.InstancedMesh(jag(new THREE.IcosahedronGeometry(1, 0), 0.22, 9, 4), rock, N);
  bits.frustumCulled = false;
  const bit = Array.from({ length: N }, (_, i) => ({
    a: (i / N) * Math.PI * 2 + rnd() * 0.4,
    r: 2.15 + rnd() * 0.75,
    y: -0.7 + rnd() * 3.4,
    s: 0.06 + rnd() * rnd() * 0.2,
    v: 0.05 + rnd() * 0.05,
    p: rnd() * 6,
  }));
  group.add(bits);
  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const at = new THREE.Vector3();
  const sc = new THREE.Vector3();

  /* ---- the portal, embers and lightning ---- */
  const portal = new THREE.ShaderMaterial({ ...PORTAL, transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uFlash: { value: 0 }, uC: { value: tint } } });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 5.0), portal);
  disc.position.set(0, 1.4, -2.1);
  disc.renderOrder = -2;
  group.add(disc);

  const E = 46;
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(E * 3), 3));
  eg.setAttribute('seed', new THREE.BufferAttribute(Float32Array.from({ length: E * 4 }, () => rnd()), 4));
  const ember = new THREE.ShaderMaterial({ ...EMBER, transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uPx: { value: 900 }, uC: { value: tint } } });
  const embers = new THREE.Points(eg, ember);
  embers.frustumCulled = false;
  const size = new THREE.Vector2();
  embers.onBeforeRender = (r, _s, cam) => {
    r.getDrawingBufferSize(size);
    ember.uniforms.uPx.value = size.y * (cam as THREE.PerspectiveCamera).projectionMatrix.elements[5] * 0.5;
  };
  group.add(embers);

  const boltMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const bolts = [
    [-1.5, 3.6, -2.0, 0.9], [1.7, 3.5, 1.9, 0.6], [0.5, 3.9, 2.5, 1.7], [-0.6, 3.9, -2.6, 2.0],
  ].map(([x, y, tx, ty]) => {
    const m = new THREE.Mesh(boltGeo(rnd, x, y, tx, ty), boltMat);
    m.position.z = -1.9;
    m.visible = false;
    group.add(m);
    return m;
  });

  const back = new THREE.PointLight(tint, 26, 9, 1.7);
  back.position.set(0, 2.1, -1.5);
  const low = new THREE.PointLight(tint, 7, 5, 1.8);
  low.position.set(0, 0.25, 2.2);
  group.add(back, low);

  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.78, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.name = 'equipRing';
  group.add(ring);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 2.05, 8.7);
  camera.lookAt(0, 0.98, 0);

  let flash = 0;
  let next = 1.4;
  let clock = 0;
  const strike = () => {
    flash = 1;
    bolts.forEach((b) => (b.visible = false));
    bolts[Math.floor(Math.random() * bolts.length)].visible = true;
    next = clock + 4.5 + Math.random() * 5;
  };
  const paint = () => {
    cracks.color.copy(tint);
    crystal.color.copy(tint).multiplyScalar(0.55);
    crystal.emissive.copy(tint);
    (ring.material as THREE.MeshBasicMaterial).color.copy(tint);
    back.color.copy(tint);
    low.color.copy(tint);
  };
  paint();

  return {
    group,
    camera,
    catPos: new THREE.Vector3(0, 0, 0.1),
    catScale: 1,
    catRotY: 0.22,
    tappables: [],
    tint(c) {
      goal.set(c);
    },
    strike,
    update(dt, t) {
      clock = t;
      tint.lerp(goal, 1 - Math.exp(-5 * dt));
      paint();
      if (t > next) strike();
      flash *= Math.exp(-6.5 * dt);
      // the stroke itself flickers twice and is gone
      const on = flash > 0.12;
      boltMat.opacity = on ? Math.min(1, flash * 1.5) * (Math.sin(t * 90) > -0.4 ? 1 : 0.25) : 0;
      if (!on) for (const b of bolts) b.visible = false;
      portal.uniforms.uT.value = t;
      portal.uniforms.uFlash.value = flash;
      ember.uniforms.uT.value = t;
      crystal.emissiveIntensity = 0.5 + Math.sin(t * 1.6) * 0.14 + flash * 0.8;
      cracks.opacity = 0.78 + Math.sin(t * 1.6 + 1) * 0.2;
      back.intensity = 26 * (0.9 + 0.1 * Math.sin(t * 2.3) + flash * 2);
      bit.forEach((b, i) => {
        const a = b.a + t * b.v;
        at.set(Math.cos(a) * b.r, b.y + Math.sin(t * 0.7 + b.p) * 0.1, Math.sin(a) * b.r * 0.7 - 0.7);
        quat.setFromEuler(eul.set(t * b.v * 4 + b.p, t * b.v * 5, b.p));
        sc.set(b.s, b.s * 0.8, b.s * 1.1);
        bits.setMatrixAt(i, mat4.compose(at, quat, sc));
      });
      bits.instanceMatrix.needsUpdate = true;
    },
  };
}
