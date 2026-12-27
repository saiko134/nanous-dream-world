/**
 * The stage of the London 2027 pass: a round square with cobbles and old
 * street lamps, high above an evening river. Behind it the city: a clock
 * tower, a bridge, a big wheel that turns, and now and then fireworks.
 */
import * as THREE from 'three';
import { mulberry32 } from '../core/util';
import { contactShadow } from '../three/builder';
import type { EnvBuild } from './environments';

const TAU = Math.PI * 2;
function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** cobbles in rings, with a compass of light stone in the middle */
const cobbles = () =>
  canvas(1024, 1024, (g) => {
    const r = mulberry32(8);
    g.fillStyle = '#3b3654';
    g.fillRect(0, 0, 1024, 1024);
    g.translate(512, 512);
    for (let k = 1; k < 17; k++) {
      const R = k * 31;
      const n = Math.round((TAU * R) / 44);
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) * 0.5) / n) * TAU;
        const v = 0.42 + r() * 0.2;
        g.save();
        g.rotate(a);
        g.translate(0, -R);
        g.fillStyle = k === 8 || k === 9 ? `hsl(${38 + r() * 8} ${44 + r() * 10}% ${62 + r() * 10}%)` : `hsl(${246 + r() * 16} ${15 + r() * 8}% ${v * 100}%)`;
        g.beginPath();
        g.roundRect(-19, -13, 38, 26, 8);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.12)';
        g.beginPath();
        g.roundRect(-16, -11, 32, 8, 5);
        g.fill();
        g.restore();
      }
    }
    for (let i = 0; i < 8; i++) {
      g.save();
      g.rotate((i / 8) * TAU);
      g.fillStyle = i % 2 ? '#d9a84a' : '#ffe2a0';
      g.beginPath();
      g.moveTo(0, -(i % 2 ? 130 : 205));
      g.lineTo(24, -26);
      g.lineTo(0, 0);
      g.lineTo(-24, -26);
      g.fill();
      g.restore();
    }
  });

/** the city at the other side of the river, with light behind hundreds of windows; without the clock tower where that one stands in front */
export const skyline = (tower = true) =>
  canvas(2048, 700, (g) => {
    const r = mulberry32(27);
    const win = (x: number, y: number, w: number, h: number, step = 17, chance = 0.5) => {
      for (let a = x + 6; a < x + w - 7; a += step * 0.72)
        for (let b = y + 9; b < y + h; b += step)
          if (r() < chance) {
            g.fillStyle = r() < 0.8 ? '#ffd98a' : '#ffb0a0';
            g.fillRect(a, b, 5, 8);
          }
    };
    const block = (x: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x, 640 - h, w, h + 60);
      win(x, 640 - h, w, h);
    };
    for (let x = -20; x < 2048; x += 46 + r() * 40) block(x, 40 + r() * 50, 90 + r() * 170, '#4a3f8c');
    for (let x = -10; x < 2048; x += 62 + r() * 52) block(x, 50 + r() * 60, 50 + r() * 110, '#332b6c');
    const dark = '#251f55';
    // a tower of glass
    g.fillStyle = '#3b3580';
    g.beginPath();
    g.moveTo(1500, 640);
    g.lineTo(1552, 150);
    g.lineTo(1562, 150);
    g.lineTo(1614, 640);
    g.fill();
    for (let y = 220; y < 640; y += 20) {
      const k = (y - 150) / 490;
      for (let i = 0; i < 6 * k + 1; i++)
        if (r() < 0.6) {
          g.fillStyle = '#a8d8ff';
          g.fillRect(1557 - 46 * k + i * 15, y, 6, 9);
        }
    }
    // a dome with a lantern on top
    g.fillStyle = dark;
    g.fillRect(330, 520, 250, 180);
    g.fillRect(385, 455, 140, 90);
    g.beginPath();
    g.ellipse(455, 458, 70, 92, 0, Math.PI, TAU);
    g.fill();
    g.fillRect(446, 330, 18, 44);
    g.fillRect(452, 305, 6, 30);
    win(340, 540, 230, 90, 24, 0.8);
    g.strokeStyle = '#ffd98a';
    g.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.moveTo(396 + i * 17, 462);
      g.lineTo(396 + i * 17, 508);
      g.stroke();
    }
    // the clock tower, lit up
    if (tower) {
      const s = g.createLinearGradient(1130, 0, 1212, 0);
      s.addColorStop(0, '#ffdf9a');
      s.addColorStop(1, '#a8743c');
      g.fillStyle = s;
      g.fillRect(1134, 210, 74, 490);
      g.fillRect(1126, 200, 90, 84);
      g.fillStyle = '#5a4a9c';
      g.beginPath();
      g.moveTo(1124, 200);
      g.lineTo(1171, 74);
      g.lineTo(1218, 200);
      g.fill();
      g.fillStyle = '#ffd98a';
      g.fillRect(1167, 52, 8, 34);
      g.fillStyle = '#fffbe6';
      g.shadowColor = '#ffe9a0';
      g.shadowBlur = 34;
      g.beginPath();
      g.arc(1171, 243, 33, 0, TAU);
      g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = '#3a2a5c';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(1171, 243, 33, 0, TAU);
      g.moveTo(1171, 243);
      g.lineTo(1171, 219);
      g.moveTo(1171, 243);
      g.lineTo(1186, 253);
      g.stroke();
      g.strokeStyle = 'rgba(90,50,30,.55)';
      g.lineWidth = 4;
      for (let x = 1146; x < 1206; x += 15) {
        g.beginPath();
        g.moveTo(x, 292);
        g.lineTo(x, 690);
        g.stroke();
      }
    }
    // the bridge with its two towers
    g.fillStyle = '#e8cfa0';
    for (const x of [1690, 1876]) {
      g.fillRect(x, 440, 52, 230);
      g.beginPath();
      g.moveTo(x - 4, 442);
      g.lineTo(x + 26, 388);
      g.lineTo(x + 56, 442);
      g.fill();
      win(x, 460, 52, 140, 26, 0.9);
    }
    g.strokeStyle = '#7ab4f0';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(1560, 590);
    g.quadraticCurveTo(1640, 610, 1700, 452);
    g.moveTo(1742, 476);
    g.lineTo(1876, 476);
    g.moveTo(1920, 452);
    g.quadraticCurveTo(1980, 610, 2060, 590);
    g.moveTo(1540, 612);
    g.lineTo(2060, 612);
    g.stroke();
  });

const spark = () =>
  canvas(64, 64, (g) => {
    const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, '#ffffff');
    d.addColorStop(0.3, 'rgba(255,255,255,.75)');
    d.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 64, 64);
  });

export function london(): EnvBuild {
  const group = new THREE.Group();
  const rnd = mulberry32(2027);
  const tint = new THREE.Color('#ffcf6a');
  const goal = tint.clone();

  /* ---- the square ---- */
  const stone = new THREE.MeshStandardMaterial({ color: '#8d84b8', roughness: 0.8 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 2.08, 0.26, 64).translate(0, -0.16, 0), stone);
  const step = new THREE.Mesh(new THREE.CylinderGeometry(2.24, 2.36, 0.24, 64).translate(0, -0.38, 0), new THREE.MeshStandardMaterial({ color: '#6b6298', roughness: 0.85 }));
  base.receiveShadow = step.receiveShadow = true;
  const top = new THREE.Mesh(new THREE.CircleGeometry(1.94, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cobbles(), roughness: 0.62 }));
  top.position.y = -0.028;
  top.receiveShadow = true;
  const gold = new THREE.MeshStandardMaterial({ color: '#f4c867', metalness: 0.95, roughness: 0.28, emissive: '#5a3a08', emissiveIntensity: 0.25 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.96, 0.035, 10, 90).rotateX(Math.PI / 2), gold);
  rim.position.y = -0.03;
  group.add(step, base, top, rim);
  const shadow = contactShadow(2.6, 2.6, 0.55);
  shadow.position.y = -0.02;
  group.add(shadow);

  /* ---- street lamps, a red pillar box, bollards with a chain ---- */
  const iron = new THREE.MeshStandardMaterial({ color: '#2a2f4a', roughness: 0.4, metalness: 0.4 });
  const glow = new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffc860', emissiveIntensity: 1.6, roughness: 0.3 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    group.add(m);
    return m;
  };
  const dot = spark();
  const halos: THREE.Sprite[] = [];
  for (const [x, z, h] of [
    [-1.62, -0.72, 2.35],
    [1.62, -0.72, 2.35],
  ]) {
    add(new THREE.CylinderGeometry(0.1, 0.15, 0.2, 10), iron, x, 0.08, z);
    add(new THREE.CylinderGeometry(0.032, 0.048, h, 10), iron, x, h / 2, z);
    for (const y of [0.42, h - 0.34]) add(new THREE.TorusGeometry(0.052, 0.018, 8, 18).rotateX(Math.PI / 2), gold, x, y, z);
    add(new THREE.CylinderGeometry(0.021, 0.021, 0.5, 8).rotateZ(Math.PI / 2), iron, x, h - 0.2, z);
    add(new THREE.CylinderGeometry(0.15, 0.095, 0.27, 6), glow, x, h + 0.14, z).castShadow = false;
    add(new THREE.CylinderGeometry(0.03, 0.18, 0.13, 6), iron, x, h + 0.34, z);
    add(new THREE.SphereGeometry(0.034, 10, 8), gold, x, h + 0.43, z);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#ffc860', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(1.7);
    s.position.set(x, h + 0.14, z);
    halos.push(s);
    group.add(s);
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.16 + (i / 8) * 0.68) + Math.PI;
    const [x, z] = [Math.cos(a) * 1.78, Math.sin(a) * 1.78];
    if (Math.abs(Math.abs(x) - 1.62) < 0.2) continue;
    add(new THREE.CylinderGeometry(0.035, 0.05, 0.4, 10), iron, x, 0.17, z);
    add(new THREE.SphereGeometry(0.05, 12, 10), gold, x, 0.39, z);
  }

  /* ---- the evening sky with the city, far behind ---- */
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 8.2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT: { value: 0 }, uC: { value: tint }, uFlash: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform float uT, uFlash; uniform vec3 uC;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main(){
          vec2 q = vUv - vec2(0.5, 0.42);
          float d = length(q * vec2(1.0, 1.25));
          vec3 c = mix(vec3(1.0, 0.56, 0.42), vec3(0.52, 0.24, 0.62), smoothstep(-0.12, 0.2, q.y));
          c = mix(c, vec3(0.10, 0.09, 0.32), smoothstep(0.1, 0.5, q.y));
          vec2 g = floor(vUv * vec2(120.0, 66.0)); float s = h(g);
          float star = step(0.985, s) * smoothstep(0.42, 0.1, length(fract(vUv * vec2(120.0, 66.0)) - 0.5)) * smoothstep(0.02, 0.24, q.y);
          c += star * (0.6 + 0.4 * sin(uT * 2.0 + s * 90.0));
          c += uC * (0.16 * smoothstep(0.42, 0.0, d) + uFlash * 0.4 * smoothstep(0.5, 0.0, d));
          gl_FragColor = vec4(c, smoothstep(0.5, 0.24, d));
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.position.set(0, 1.75, -5.6);
  sky.renderOrder = -5;
  group.add(sky);
  const city = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 3.62), new THREE.MeshBasicMaterial({ map: skyline(), transparent: true, depthWrite: false }));
  city.position.set(0.1, 1.04, -5.0);
  city.renderOrder = -4;
  group.add(city);

  /* ---- the big wheel ---- */
  const wheel = new THREE.Group();
  wheel.position.set(-1.98, 1.62, -4.6);
  const bright = new THREE.MeshBasicMaterial({ color: '#ffb0dc' });
  const thin = new THREE.MeshBasicMaterial({ color: '#c49af0', transparent: true, opacity: 0.6 });
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.022, 6, 90), bright), new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.01, 5, 80), thin));
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 2.1, 4), thin);
    s.rotation.z = (i / 16) * Math.PI;
    wheel.add(s);
  }
  const N = 20;
  const pods = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
  const M = new THREE.Matrix4();
  const podC = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    pods.setMatrixAt(i, M.makeTranslation(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0));
    pods.setColorAt(i, podC.set(['#ffe27a', '#ff8ac0', '#8fe0ff'][i % 3]));
  }
  wheel.add(pods);
  const legs = new THREE.MeshBasicMaterial({ color: '#6b58b8' });
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, 1.9, 6), legs);
    l.position.set(-1.98 + s * 0.42, 0.75, -4.62);
    l.rotation.z = s * 0.45;
    group.add(l);
  }
  group.add(wheel);

  /* ---- mist over the river, and fireworks ---- */
  const mist = Array.from({ length: 7 }, (_, i) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: i % 2 ? '#ffd0e4' : '#d4ccff', transparent: true, opacity: 0.26, depthWrite: false }));
    m.scale.set(3.4 + rnd() * 1.6, 1.0 + rnd() * 0.5, 1);
    m.position.set(-4 + i * 1.3, -0.35 + rnd() * 0.3, -3.6 + rnd() * 0.7);
    group.add(m);
    return { m, x: m.position.x, v: 0.12 + rnd() * 0.12 };
  });
  const P = 46;
  const shells = Array.from({ length: 4 }, () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P * 3), 3));
    const dir = Float32Array.from({ length: P * 3 }, () => 0);
    for (let i = 0; i < P; i++) {
      const a = (i / P) * TAU + rnd() * 0.1;
      const r = 0.55 + 0.45 * Math.sqrt(rnd());
      dir.set([Math.cos(a) * r, Math.sin(a) * r, (rnd() - 0.5) * 0.4], i * 3);
    }
    const mat = new THREE.PointsMaterial({ map: dot, color: '#ffffff', size: 0.17, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Points(geo, mat);
    p.frustumCulled = false;
    p.visible = false;
    group.add(p);
    return { p, geo, dir, mat, t0: -9, at: new THREE.Vector3() };
  });

  const back = new THREE.PointLight('#ffb0a0', 20, 9, 1.7);
  back.position.set(0, 2.2, -1.6);
  const low = new THREE.PointLight(tint, 6, 5, 1.8);
  low.position.set(0, 0.4, 2.3);
  group.add(back, low);

  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.78, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.name = 'equipRing';
  group.add(ring);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 2.05, 8.7);
  camera.lookAt(0, 0.98, 0);

  let clock = 0;
  let next = 1.2;
  let flash = 0;
  let n = 0;
  const COLORS = ['#ff5f7a', '#ffffff', '#6fa8ff', '#ffd35c'];
  const shoot = (big = false) => {
    const s = shells[n++ % shells.length];
    s.t0 = clock;
    s.at.set((Math.random() - 0.5) * 4.6, 2.75 + Math.random() * 0.75, -4.2);
    s.mat.color.set(big ? `#${goal.getHexString()}` : COLORS[n % COLORS.length]);
    s.p.visible = true;
    flash = big ? 1 : 0.5;
  };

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
    strike() {
      shoot(true);
      setTimeout(() => shoot(true), 160);
      next = clock + 2.6;
    },
    update(dt, t) {
      clock = t;
      tint.lerp(goal, 1 - Math.exp(-5 * dt));
      low.color.copy(tint);
      (ring.material as THREE.MeshBasicMaterial).color.copy(tint);
      if (t > next) {
        shoot();
        next = t + 1.5 + Math.random() * 2.6;
      }
      flash *= Math.exp(-4 * dt);
      const u = (sky.material as THREE.ShaderMaterial).uniforms;
      u.uT.value = t;
      u.uFlash.value = flash;
      wheel.rotation.z = -t * 0.07;
      for (const h of halos) h.material.opacity = 0.55 + 0.06 * Math.sin(t * 3 + h.position.x);
      for (const { m, x, v } of mist) m.position.x = ((((x + t * v + 5) % 10) + 10) % 10) - 5;
      back.intensity = 20 + flash * 26;
      for (const s of shells) {
        const k = (t - s.t0) / 1.7;
        if (k > 1 || k < 0) {
          s.p.visible = false;
          continue;
        }
        const r = 1.05 * (1 - (1 - k) ** 3);
        const a = s.geo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < P; i++) a.setXYZ(i, s.at.x + s.dir[i * 3] * r, s.at.y + s.dir[i * 3 + 1] * r - k * k * 0.42, s.at.z + s.dir[i * 3 + 2] * r);
        a.needsUpdate = true;
        s.mat.opacity = (1 - k) ** 1.4;
        s.mat.size = 0.2 * (1 - k * 0.5);
      }
    },
  };
}
