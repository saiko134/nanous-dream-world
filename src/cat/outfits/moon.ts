/**
 * What you wear on the way to 100% (config/moon.ts): the Moon Lantern and the
 * Aurora Wings, and three whole outfits. The Dream Catcher with a web of moon
 * thread behind him, the Dream Keeper who locks and opens the night, and the
 * Dream Legend: a coat of real night sky, a full moon behind his head, planets
 * on his crown. Nobody gets that last one without doing everything there is.
 */
import * as THREE from 'three';
import type { AccessoryId, SkinId } from '../../config/cosmetics';
import type { Cat } from '../CatRig';
import { H, V, chain, cuff, cutout, dice, drift, floorLight, frontLegs, furGeo, furMat, group, hindParts, lathe, mat, onBody, silver, uvs, type AccessoryBuilder, type SkinBuilder } from '../dress';
import { HEAD_MID, beadGeo, bodyShell, drape, embers, glowSprite, gold, headYP, lit, mesh, onHead, once, pack, quill, slab, tube } from '../parts';
import { drawStar, galaxyTexture, make } from '../textures';
import { starDot } from './fabrics';
import { onTail } from './gear';
import { crescent, felt, gloss, metal, smoothProf, star5, wears, woven } from './whiskerwick';

const TAU = Math.PI * 2;
const ball = beadGeo;
type P3 = [number, number, number];
const ringGeo = (R: number, r: number, seg = 48) => once(`mnRing${R}-${r}-${seg}`, () => new THREE.TorusGeometry(R, r, 8, seg));
const flatRing = (R: number, r: number, seg = 48) => once(`mnFlat${R}-${r}-${seg}`, () => new THREE.TorusGeometry(R, r, 8, seg).rotateX(H));
const at = (v: THREE.Vector3): P3 => [v.x, v.y, v.z];

/* ---------------- big things stay upright, also when he walks or sleeps ---------------- */

const P = new THREE.Vector3();
const Q1 = new THREE.Quaternion();
const Q2 = new THREE.Quaternion();
/** something large that stands behind his head, wherever his head is */
function behindHead(cat: Cat, g: THREE.Object3D, up: number, back: number, low: number) {
  cat.head.getWorldPosition(P);
  cat.root.worldToLocal(P);
  g.position.set(P.x * 0.7, Math.max(low, P.y + up), P.z - back);
}
/** keeps something on his back pointing up */
function upright(cat: Cat, g: THREE.Object3D) {
  g.parent!.getWorldQuaternion(Q1);
  g.quaternion.copy(Q1.invert()).multiply(cat.root.getWorldQuaternion(Q2));
}

/* ================================================================== */
/* Light, moon and stars                                                 */
/* ================================================================== */

/** cloth that goes all round is much wider than high: this draws a figure there in its own shape */
const inShape = (g: CanvasRenderingContext2D, x: number, y: number, k: number, draw: () => void) => {
  g.save();
  g.translate(x, y);
  g.scale(k, 1);
  draw();
  g.restore();
};
const moonSign = (g: CanvasRenderingContext2D, R: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(0, 0, R, 0.8, TAU - 0.8);
  g.arc(R * 0.45, 0, R * 0.75, TAU - 1.16, 1.16, true);
  g.fill();
};

interface Quill {
  /** where it grows, which way it points (0 = up, + = outwards), how long, how wide */
  from: [number, number];
  a: number;
  len: number;
  wide: number;
  /** how far the tip bends down */
  bend: number;
  z?: number;
}
/** One wing of feathers made of light, in one go. The colours run through them, and little stars light up inside. */
function lightWing(key: string, quills: Quill[], c: [string, string, string, string], o: { hot?: string; ripple?: number; body?: number } = {}) {
  const geo = once(key, () => {
    const pos: number[] = [];
    const uv: number[] = [];
    const who: number[] = [];
    const idx: number[] = [];
    const NU = 6;
    const NV = 30;
    quills.forEach((q, n) => {
      const dir = new THREE.Vector2(Math.sin(q.a), Math.cos(q.a));
      const side = new THREE.Vector2(dir.y, -dir.x);
      const base = pos.length / 3;
      for (let j = 0; j <= NV; j++) {
        const v = j / NV;
        const w = q.wide * (Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9)) ** 0.62 * (1 - 0.25 * v) + 0.06 * (1 - v));
        for (let i = 0; i <= NU; i++) {
          const u = i / NU - 0.5;
          const x = q.from[0] + dir.x * q.len * v + side.x * (u * w + q.bend * v * v);
          const y = q.from[1] + dir.y * q.len * v + side.y * (u * w + q.bend * v * v);
          pos.push(x, y, (q.z ?? 0) + n * 0.006 - 0.12 * v * v * q.len - Math.abs(u) * w * 0.25);
          uv.push(i / NU, v);
          who.push(n / quills.length);
          if (i < NU && j < NV) {
            const a = base + j * (NU + 1) + i;
            idx.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1);
          }
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('who', new THREE.Float32BufferAttribute(who, 1));
    g.setIndex(idx);
    return g;
  });
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uC: { value: c.map((x) => new THREE.Color(x)) }, uHot: { value: new THREE.Color(o.hot ?? '#ffffff') }, uR: { value: o.ripple ?? 0.05 }, uB: { value: o.body ?? 0.86 } },
    vertexShader: `
      attribute float who; uniform float uT, uR; varying vec2 vUv; varying float vW;
      void main(){
        vUv = uv; vW = who; vec3 p = position;
        float k = uv.y * uv.y;
        p.z += sin(uT * 1.7 + who * 7.0 + uv.y * 3.0) * uR * k;
        p.y += sin(uT * 1.3 + who * 5.0) * uR * 0.6 * k;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float uT, uB; uniform vec3 uC[4]; uniform vec3 uHot; varying vec2 vUv; varying float vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        float x = abs(vUv.x - 0.5) * 2.0;
        float t = clamp(vUv.y * 0.92 + 0.12 * sin(uT * 0.6 + vW * 9.0) + 0.05, 0.0, 1.0) * 3.0;
        vec3 c = t < 1.0 ? mix(uC[0], uC[1], t) : t < 2.0 ? mix(uC[1], uC[2], t - 1.0) : mix(uC[2], uC[3], t - 2.0);
        // curtains of light that move outwards
        float band = 0.5 + 0.5 * sin(vUv.y * 8.0 - uT * 1.5 + vW * 6.0 + sin(vUv.x * 5.0 + uT * 0.7) * 0.9);
        c = mix(c, uHot, 0.42 * band * band * band);
        // the fine hairs of a feather, its shaft and a bright edge
        c *= 0.9 + 0.1 * sin(vUv.y * 150.0 + x * 42.0);
        c = mix(c, uHot, 0.75 * smoothstep(0.1, 0.0, x));
        c = mix(c, uHot, 0.7 * smoothstep(0.8, 1.0, x));
        vec2 q = vec2(vUv.x * 5.0, vUv.y * 20.0);
        vec2 f = fract(q) - 0.5;
        float h = hash(floor(q) + vW * 31.0);
        float star = step(0.86, h) * pow(0.5 + 0.5 * sin(uT * 2.6 + h * 90.0), 5.0) * smoothstep(0.42, 0.0, length(f));
        c = mix(c, vec3(1.0), star);
        float a = mix(1.0, 0.72, vUv.y) * uB * smoothstep(0.0, 0.05, vUv.y);
        gl_FragColor = vec4(c, max(a, star));
        #include <colorspace_fragment>
      }`,
  });
  return { geo, m };
}

/** the face of the full moon; one of its craters is a paw */
const moonFace = () =>
  make('mnMoon', 1024, (g, s) => {
    const base = g.createRadialGradient(s * 0.4, s * 0.36, s * 0.05, s / 2, s / 2, s * 0.52);
    base.addColorStop(0, '#fffdf0');
    base.addColorStop(0.55, '#ffeeb4');
    base.addColorStop(0.86, '#ffd36e');
    base.addColorStop(1, '#f7ab3c');
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    const r = dice(12);
    for (let i = 0; i < 26; i++) {
      const x = r() * s;
      const y = r() * s;
      const R = s * (0.05 + r() * 0.13);
      const d = g.createRadialGradient(x, y, 0, x, y, R);
      d.addColorStop(0, 'rgba(226,150,60,.26)');
      d.addColorStop(1, 'rgba(226,150,60,0)');
      g.fillStyle = d;
      g.fillRect(0, 0, s, s);
    }
    const crater = (x: number, y: number, rx: number, ry: number, turn = 0) => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.fillStyle = 'rgba(214,132,44,.42)';
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, 0, TAU);
      g.fill();
      g.strokeStyle = 'rgba(255,255,240,.85)';
      g.lineWidth = Math.max(2, rx * 0.16);
      g.beginPath();
      g.ellipse(rx * 0.05, ry * 0.08, rx, ry, 0, 0.1, 2.4);
      g.stroke();
      g.strokeStyle = 'rgba(170,90,24,.3)';
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, 3.3, 5.6);
      g.stroke();
      g.restore();
    };
    for (let i = 0; i < 44; i++) {
      const R = s * (0.006 + r() * r() * 0.036);
      crater(r() * s, r() * s, R, R * 0.94);
    }
    // the paw, top left where his head leaves room for it
    const [x, y, k] = [s * 0.2, s * 0.24, s * 0.052];
    crater(x, y + k * 0.9, k * 1.12, k * 0.9, -0.2);
    crater(x - k * 1.35, y - k * 0.1, k * 0.42, k * 0.56, -0.5);
    crater(x - k * 0.5, y - k * 0.75, k * 0.44, k * 0.6, -0.15);
    crater(x + k * 0.5, y - k * 0.75, k * 0.44, k * 0.6, 0.15);
    crater(x + k * 1.35, y - k * 0.1, k * 0.42, k * 0.56, 0.5);
  });

/** a little world: its own colours, bands or patches, sometimes a ring */
function planet(parent: THREE.Object3D, p: P3, size: number, c: [string, string, string], ring?: string) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(0.3, 0, 0.35);
  const m = mat(`mnPl${c[0]}`, () => {
    const t = make(`mnPlT${c[0]}`, 128, (d, s) => {
      d.fillStyle = c[0];
      d.fillRect(0, 0, s, s);
      const r = dice(c[0].charCodeAt(2) + 3);
      for (let i = 0; i < 9; i++) {
        d.fillStyle = i % 2 ? c[1] : c[2];
        d.globalAlpha = 0.45 + r() * 0.4;
        d.beginPath();
        const y = (i / 9) * s;
        d.moveTo(0, y);
        for (let x = 0; x <= s; x += 8) d.lineTo(x, y + Math.sin((x / s) * TAU * 2 + i) * 4);
        for (let x = s; x >= 0; x -= 8) d.lineTo(x, y + 5 + r() * 4 + Math.sin((x / s) * TAU * 2 + i) * 3);
        d.fill();
      }
      d.globalAlpha = 1;
    });
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.35, clearcoat: 1, emissive: c[0], emissiveIntensity: 0.28 });
  });
  mesh(ball(), m, g, [0, 0, 0], [0, 0, 0], [size, size, size]).userData.loose = true;
  if (ring) mesh(once('mnPlRing', () => new THREE.RingGeometry(1.35, 2.05, 48).rotateX(H)), mat(`mnPlR${ring}`, () => new THREE.MeshStandardMaterial({ color: ring, emissive: ring, emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.4 })), g, [0, 0, 0], [0.25, 0, 0], [size, size, size]);
  parent.add(g);
  return g;
}

/** a leaf-shaped feather of cloth, root at the origin, hanging down */
const plume = (len: number, wide: number) =>
  once(`mnPlume${len}-${wide}`, () => {
    const g = slab(10, 28, (u, v, side) => {
      const w = wide * Math.sin(Math.PI * Math.min(1, 0.08 + v * 0.92)) ** 0.7 * (0.75 + 0.35 * v);
      // little gaps between the barbs
      const x = (u - 0.5) * 2;
      const cut = Math.abs(x) > 0.75 ? 0.9 + 0.1 * Math.sin(v * 70 + Math.sign(x)) : 1;
      return V(x * w * 0.5 * cut, -v * len - Math.abs(x) * w * 0.22, 0.04 * Math.sin(v * 2.6) - Math.abs(x) * w * 0.12 + (side ? 0.004 : -0.004));
    });
    return g;
  });
const plumeMat = (key: string, a: string, b: string, tip: string) =>
  mat(key, () => {
    const t = make(`${key}T`, 256, (g, s) => {
      // (the root is at the bottom of the drawing)
      const d = g.createLinearGradient(0, s, 0, 0);
      d.addColorStop(0, a);
      d.addColorStop(0.62, b);
      d.addColorStop(0.8, b);
      d.addColorStop(0.83, tip);
      d.addColorStop(1, tip);
      g.fillStyle = d;
      g.fillRect(0, 0, s, s);
      g.lineWidth = 1.6;
      for (let y = -s * 0.4; y < s; y += 5) {
        g.strokeStyle = y % 15 ? 'rgba(255,255,255,.2)' : 'rgba(0,30,50,.2)';
        g.beginPath();
        g.moveTo(s / 2, y + s * 0.18);
        g.lineTo(0, y + s * 0.3);
        g.moveTo(s / 2, y + s * 0.18);
        g.lineTo(s, y + s * 0.3);
        g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,.85)';
      g.fillRect(s * 0.485, 0, s * 0.03, s);
    });
    return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.6, sheen: 0.8, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide, emissive: b, emissiveIntensity: 0.12 });
  });

/** a cog wheel with holes, flat, facing +z */
const cog = (teeth: number, R: number, holes = 5) =>
  once(`mnCog${teeth}-${R}`, () => {
    const s = new THREE.Shape();
    const n = teeth * 4;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const r = i % 4 < 2 ? R : R * 0.84;
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(r, 0);
    }
    for (let k = 0; k < holes; k++) {
      const a = (k / holes) * TAU;
      const h = new THREE.Path();
      h.absarc(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, R * 0.17, 0, TAU, true);
      s.holes.push(h);
    }
    return cutout(s, R * 0.1, R * 0.03, 10, 1);
  });

/** a keyhole */
const keyhole = (k: number) =>
  once(`mnHole${k}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-0.3 * k, -1 * k);
    s.lineTo(0.3 * k, -1 * k);
    s.lineTo(0.16 * k, 0.05 * k);
    s.absarc(0, 0.36 * k, 0.36 * k, -1.1, Math.PI + 1.1, false);
    s.closePath();
    return cutout(s, 0.012, 0.004, 14, 1);
  });

/** a lantern with a slice of moon in it: hangs from the origin */
function moonLamp(parent: THREE.Object3D, parts: THREE.Object3D[], k = 1) {
  const g = group(parent, parts, [0, 0, 0], [0, 0, 0], k);
  const brass = metal('#e2a94c', 0.24);
  mesh(ringGeo(0.034, 0.009, 20), brass, g, [0, -0.03, 0]);
  mesh(once('mnLampRoof', () => lathe(smoothProf([[0.002, 0.0], [0.03, -0.02], [0.05, -0.07], [0.12, -0.115], [0.168, -0.135], [0.17, -0.155], [0.1, -0.15]], 24), 8)), gloss('#3f5ac8', 0.25), g, [0, -0.06, 0]);
  mesh(ball(), brass, g, [0, -0.065, 0], [0, 0, 0], [0.026, 0.026, 0.026]);
  mesh(flatRing(0.165, 0.012, 32), brass, g, [0, -0.215, 0]);
  mesh(once('mnLampFoot', () => lathe(smoothProf([[0.09, 0.02], [0.155, 0.0], [0.15, -0.03], [0.07, -0.05], [0.03, -0.09], [0.001, -0.11]], 20), 8)), gloss('#3f5ac8', 0.25), g, [0, -0.62, 0]);
  mesh(flatRing(0.15, 0.012, 32), brass, g, [0, -0.615, 0]);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    mesh(once('mnLampRib', () => tube([V(0.155, 0.2, 0), V(0.205, 0.08, 0), V(0.205, -0.08, 0), V(0.145, -0.2, 0)], 0.009, 18, 6)), brass, g, [0, -0.415, 0], [0, a, 0]);
    // and a small star where the ribs begin
    if (i % 2) mesh(ball(), lit('#ffe7a0', 0.7), g, [Math.sin(a + H) * 0.17, -0.215, Math.cos(a + H) * 0.17], [0, 0, 0], [0.017, 0.017, 0.017]);
  }
  pack(g);
  const glass = mat('mnLampG', () => new THREE.MeshPhysicalMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.2, roughness: 0.03, clearcoat: 1, depthWrite: false }));
  mesh(once('mnLampGl', () => lathe(smoothProf([[0.14, 0.2], [0.19, 0.08], [0.19, -0.08], [0.13, -0.2]], 16), 32)), glass, g, [0, -0.415, 0]).castShadow = false;
  const moon = group(g, parts, [0, -0.415, 0]);
  mesh(once('mnLampMoon', () => cutout(crescent(0.115), 0.03, 0.018, 24, 4).translate(-0.02, 0, -0.015)), new THREE.MeshStandardMaterial({ color: '#fff3c2', emissive: '#ffc23a', emissiveIntensity: 0.75, roughness: 0.4 }), moon, [0, 0, 0], [0, 0, 0.45]);
  mesh(star5(), lit('#ffffff', 1), moon, [0.055, 0.02, 0], [0, 0, 0.2], [0.55, 0.55, 0.6]);
  const halo = glowSprite('#ffdf8a', 0.95, 0.75);
  halo.position.y = -0.415;
  const core = glowSprite('#ffd98a', 0.5, 0.35);
  core.position.y = -0.415;
  g.add(halo, core);
  return {
    g,
    tick: (t: number) => {
      moon.rotation.y = Math.sin(t * 0.9) * 0.7;
      moon.position.y = -0.415 + Math.sin(t * 1.7) * 0.012;
      halo.material.opacity = 0.62 + Math.sin(t * 2.3) * 0.1 + Math.sin(t * 7.1) * 0.03;
      halo.scale.setScalar(0.95 + Math.sin(t * 2.3) * 0.05);
    },
  };
}

/* ================================================================== */
/* 20%: the Moon Lantern                                                 */
/* ================================================================== */

const moonLantern: AccessoryBuilder = (cat, parts) => {
  const staff = group(cat.anchors.legFR, parts, [-0.17, -0.76, 0.2], [0.03, 0.18, 0.12]);
  const wood = mat('mnStaffW', () => new THREE.MeshPhysicalMaterial({ map: woven('mnStaffT', '#6b4a8c', (g, s) => {
    const r = dice(5);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = r() < 0.5 ? 'rgba(255,220,255,.14)' : 'rgba(30,8,60,.25)';
      g.lineWidth = 2 + r() * 5;
      const x = r() * s;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 40, s * 0.3, x - 40, s * 0.7, x, s);
      g.stroke();
    }
  }, 512), roughness: 0.45, clearcoat: 0.6 }));
  // a shepherd's crook, thicker at the foot, rolled up at the end
  const line = [V(0, 0, 0), V(0.01, 0.5, 0.01), V(-0.01, 1.05, 0), V(-0.01, 1.42, 0), V(-0.09, 1.64, 0.01), V(-0.27, 1.72, 0.02), V(-0.43, 1.62, 0.02), V(-0.46, 1.47, 0.02), V(-0.38, 1.42, 0.02), V(-0.34, 1.5, 0.02)];
  mesh(once('mnStaff', () => quill(line, 0.036, (u) => 1.1 - 0.62 * u + 0.12 * Math.sin(u * 42) * (1 - u), 90, 10)), wood, staff);
  mesh(ball(), wood, staff, [-0.345, 1.5, 0.02], [0, 0, 0], [0.026, 0.026, 0.026]);
  for (const [y, r] of [[0.05, 0.046], [0.88, 0.043], [0.95, 0.043], [1.3, 0.038]] as const) mesh(flatRing(r, 0.011, 20), gold(), staff, [0, y, 0]);
  // cloth wound round the grip, its two ends in the wind
  for (let i = 0; i < 7; i++) mesh(flatRing(0.041, 0.017, 18), felt('#f0a35e', '#ffe0b0'), staff, [0, 0.62 + i * 0.03, 0.005], [0.16, 0, 0.1]);
  // a vine with little stars climbs up
  mesh(once('mnVine', () => tube(Array.from({ length: 46 }, (_, i) => {
    const y = 0.12 + (i / 45) * 1.25;
    return V(Math.sin(i * 0.62) * 0.047, y, Math.cos(i * 0.62) * 0.047);
  }), 0.008, 160, 5)), gloss('#8fe0b0', 0.4), staff);
  for (let i = 0; i < 9; i++) {
    const k = i * 5 + 2;
    const a = k * 0.62;
    mesh(star5(), lit(i % 3 ? '#ffe28a' : '#ffffff', 0.85), staff, [Math.sin(a) * 0.066, 0.12 + (k / 45) * 1.25, Math.cos(a) * 0.066], [0, a, i], [0.62, 0.62, 0.62]);
  }
  pack(staff);
  const flags = [0, 1].map((i) => mesh(once('mnFlag' + i, () => slab(4, 14, (u, v, side) => V(0.02 + v * (0.26 - i * 0.07), 0.02 - v * v * 0.1 - (u - 0.5) * 0.055 * (1 - 0.3 * v), 0.02 * Math.sin(v * 7 + i) + (side ? 0.003 : -0.003)))), felt('#f0a35e', '#ffe0b0'), staff, [0.03, 0.62 - i * 0.02, 0.02], [0, -0.3 - i * 0.4, -0.2 - i * 0.35]));
  const hook = group(staff, parts, [-0.44, 1.44, 0.02]);
  const lamp = moonLamp(hook, parts, 1.02);
  const moths = Array.from({ length: 4 }, (_, i) => {
    const s = glowSprite(i % 2 ? '#fff3c4' : '#ffc46a', 0.1, 0.9);
    hook.add(s);
    return s;
  });
  const dust = embers(hook, parts, { color: '#ffb84a', hot: '#fff8dc', n: 12, radius: 0.26, height: 0.75, size: 0.03, speed: 0.22, swirl: 0.8 });
  hook.children[hook.children.length - 1].position.y = -0.85;
  return (t) => {
    lamp.tick(t);
    dust(t);
    hook.rotation.z = Math.sin(t * 1.5) * 0.07;
    hook.rotation.x = Math.sin(t * 1.1 + 1) * 0.05;
    flags.forEach((f, i) => (f.rotation.y = -0.3 - i * 0.4 + Math.sin(t * 2.4 + i) * 0.22));
    moths.forEach((s, i) => {
      const a = t * (0.9 + i * 0.17) * (i % 2 ? 1 : -1) + i * 1.7;
      s.position.set(Math.cos(a) * (0.27 + i * 0.02), -0.42 + Math.sin(t * 1.3 + i * 2) * 0.2, Math.sin(a) * 0.27);
      s.material.opacity = 0.55 + 0.4 * Math.sin(t * 5 + i * 2);
    });
  };
};

/* ================================================================== */
/* 60%: the Aurora Wings                                                 */
/* ================================================================== */

const wingQuills = (n: number, o: { a0: number; a1: number; long: number; short: number; wide: number; bend: number; arm: (u: number) => [number, number]; z?: number }): Quill[] =>
  Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1);
    const L = o.long + (o.short - o.long) * u ** 1.15;
    return { from: o.arm(1 - u), a: o.a0 + (o.a1 - o.a0) * u, len: L * (0.92 + 0.08 * Math.cos(i * 2.2)), wide: o.wide * (1 - 0.22 * u), bend: o.bend * (1 - 0.6 * u), z: o.z };
  });

/** a pair of wings of light on his back: long feathers, short ones on top, a golden arm */
function lightWings(cat: Cat, parts: THREE.Object3D[], key: string, c: [string, string, string, string], c2: [string, string, string, string], o: { k?: number; y?: number; arm: THREE.Material; stone: string; hot?: string }) {
  const arm = (u: number): [number, number] => [0.02 + 0.62 * u, 0.02 + 0.5 * Math.sin(u * 1.75)];
  const long = lightWing(`${key}L`, wingQuills(10, { a0: 0.42, a1: 2.35, long: 1.36, short: 0.52, wide: 0.29, bend: 0.26, arm }), c, { ripple: 0.07, hot: o.hot });
  const cover = lightWing(`${key}S`, wingQuills(9, { a0: 0.55, a1: 2.4, long: 0.66, short: 0.3, wide: 0.22, bend: 0.1, arm, z: 0.05 }), c2, { ripple: 0.03, body: 0.94, hot: o.hot });
  const mount = group(cat.anchors.back, parts);
  const wings = ([1, -1] as const).map((s) => {
    const hinge = group(mount, parts, [0.13 * s, 0.12 + (o.y ?? 0), -0.04], [0, 0, 0], o.k ?? 1);
    const w = group(hinge, parts);
    w.scale.set(s, 1, 1);
    for (const [l, order] of [[long, 2], [cover, 3]] as const) {
      const m = mesh(l.geo, l.m, w);
      m.castShadow = false;
      m.renderOrder = order;
      m.frustumCulled = false;
    }
    const bones = group(w, parts, [0, 0, 0.075]);
    mesh(once('mnArm', () => quill(Array.from({ length: 9 }, (_, i) => V(...arm(i / 8), 0)), 0.036, (u) => 1.1 - 0.55 * u, 40, 10)), o.arm, bones);
    for (let i = 0; i < 5; i++) {
      const [x, y] = arm(0.14 + i * 0.2);
      mesh(ball(), gloss(o.stone, 0.05, { emissive: new THREE.Color(o.stone), emissiveIntensity: 0.7 }), bones, [x, y, 0.028], [0, 0, 0], [0.036 - i * 0.003, 0.036 - i * 0.003, 0.026]);
      mesh(ringGeo(0.034, 0.007, 18), o.arm, bones, [x, y, 0.02]);
    }
    const [tx, ty] = arm(1);
    mesh(star5(), lit('#ffffff', 0.9), bones, [tx, ty, 0.01], [0, 0, 0.3], [1.15, 1.15, 1]);
    pack(bones);
    const shine = glowSprite(o.stone, 0.42, 0.6);
    shine.position.set(tx, ty, 0.1);
    w.add(shine);
    return { hinge, s, shine };
  });
  return (t: number) => {
    long.m.uniforms.uT.value = cover.m.uniforms.uT.value = t;
    upright(cat, mount);
    const go = Math.max(0, Math.sin(((t % 7) / 1.6) * Math.PI)) * (t % 7 < 1.6 ? 1 : 0);
    const beat = Math.sin(t * 1.5) * 0.09 + go * Math.sin(t * 13) * 0.3;
    for (const { hinge, s, shine } of wings) {
      hinge.rotation.y = s * (0.26 + beat);
      hinge.rotation.z = s * (0.02 + beat * 0.3);
      shine.material.opacity = 0.45 + 0.25 * Math.sin(t * 2.6 + s);
    }
  };
}

const auroraWings: AccessoryBuilder = (cat, parts) => {
  const beat = lightWings(cat, parts, 'mnAur', ['#3affc0', '#22c8f0', '#5a78ff', '#e07bff'], ['#d8fff0', '#6affd0', '#3fb8ff', '#8f8bff'], { arm: silver(), stone: '#5ff5d2', y: 0.05 });
  // threads of light that wave after them
  const threads = drift(cat.root, parts, { map: starDot(), colors: ['#7affd8', '#8fb4ff', '#f0b0ff'], n: 20, inner: 0.6, radius: 1.45, height: 2.3, size: 0.09, speed: 0.1, swirl: 0.35, sway: 0.09, spin: 0.7, add: true });
  return (t) => {
    beat(t);
    threads(t);
  };
};

/* ================================================================== */
/* 40%: the Dream Catcher                                                */
/* ================================================================== */

const catcherWeave = (key: string, light: string, main: string, deep: string) => () =>
  woven(key, main, (g, s) => {
    // bands of a woven blanket: moons, stars and mountains
    const band = (y: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(0, y * s, s, h * s);
    };
    const zig = (y: number, h: number, n: number, c: string) => {
      g.fillStyle = c;
      for (let i = 0; i < n; i++) {
        const x = (i / n) * s;
        const w = s / n;
        g.beginPath();
        g.moveTo(x, (y + h) * s);
        g.lineTo(x + w / 2, y * s);
        g.lineTo(x + w, (y + h) * s);
        g.fill();
      }
    };
    band(0, 0.1, deep);
    band(0.1, 0.014, '#ffe2a0');
    zig(0.12, 0.06, 26, light);
    band(0.18, 0.014, '#ff9f8a');
    band(0.2, 0.17, deep);
    for (let i = 0; i < 12; i++) {
      const x = ((i + 0.5) / 12) * s;
      const y = 0.285 * s;
      inShape(g, x, y, 0.28, () => (i % 2 ? drawStar(g, 0, 0, s * 0.066, s * 0.03, '#ffe2a0', 5) : moonSign(g, s * 0.06, '#fff6dc')));
    }
    band(0.385, 0.014, '#ff9f8a');
    zig(0.41, 0.05, 32, '#ffe2a0');
    band(0.46, 0.03, light);
    band(0.5, 0.012, deep);
    band(0.53, 0.012, deep);
    zig(0.58, 0.09, 18, deep);
    band(0.67, 0.02, '#ffe2a0');
    band(0.72, 0.012, '#ff9f8a');
    zig(0.77, 0.05, 40, light);
    band(0.84, 0.16, deep);
    // the threads that run the other way
    for (let x = 0; x < s; x += 6) {
      g.fillStyle = x % 12 ? 'rgba(255,255,255,.06)' : 'rgba(0,20,40,.1)';
      g.fillRect(x, 0, 3, s);
    }
  });

/** the web between the hoop: rows of loops, each caught on the one before */
function web(R: number, inner: number, n: number, rows: number, r: number) {
  return once(`mnWeb${R}-${n}`, () => {
    const g = new THREE.Group();
    const dummy = new THREE.MeshBasicMaterial();
    const node = (k: number, i: number) => {
      const rr = R - (R - inner) * (1 - (1 - k / rows) ** 1.35);
      const a = ((i + (k % 2) / 2) / n) * TAU;
      return V(Math.sin(a) * rr, Math.cos(a) * rr, 0);
    };
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < n; i++) {
        const a = node(k, i);
        for (const b of [node(k + 1, i - (k % 2 ? 0 : 1)), node(k + 1, i + (k % 2 ? 1 : 0))]) {
          const m = a.clone().add(b).multiplyScalar(0.5);
          m.multiplyScalar(0.985);
          mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 5, r, 5), dummy, g);
        }
      }
    pack(g);
    return (g.children[0] as THREE.Mesh).geometry;
  });
}
const webNode = (R: number, inner: number, n: number, rows: number, k: number, i: number) => {
  const rr = R - (R - inner) * (1 - (1 - k / rows) ** 1.35);
  const a = ((i + (k % 2) / 2) / n) * TAU;
  return V(Math.sin(a) * rr, Math.cos(a) * rr, 0);
};

/** a dream in a bubble */
function dreamBubble(parent: THREE.Object3D, parts: THREE.Object3D[], p: P3, size: number, kind: number, color: string) {
  const g = group(parent, parts, p, [0, 0, 0], size);
  const glass = mat('mnBub' + color, () => new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: 0.32, roughness: 0.02, clearcoat: 1, depthWrite: false, emissive: color, emissiveIntensity: 0.25 }));
  const inside = group(g, parts);
  if (kind === 0) mesh(star5(), lit('#ffe27a', 0.9), inside, [0, 0, -0.06], [0, 0, 0], [9, 9, 9]);
  else if (kind === 1) mesh(once('mnBubMoon', () => cutout(crescent(0.5), 0.12, 0.06, 18, 2).translate(-0.05, 0, -0.06)), lit('#fff3c4', 0.8), inside, [0, 0, 0], [0, 0, 0.5]);
  else if (kind === 2) {
    // a sheep, of course
    for (const [x, y, r] of [[0, 0, 0.3], [-0.24, 0.05, 0.22], [0.2, 0.07, 0.22], [0.02, 0.2, 0.22], [-0.1, -0.13, 0.2], [0.14, -0.13, 0.2]]) mesh(ball(), gloss('#ffffff', 0.8), inside, [x, y, 0], [0, 0, 0], [r, r, r]);
    mesh(ball(), gloss('#4a3a58', 0.5), inside, [0.38, 0.06, 0.08], [0, 0, 0], [0.15, 0.17, 0.14]);
    for (const x of [-0.17, 0.02, 0.2]) mesh(ball(), gloss('#4a3a58', 0.5), inside, [x, -0.38, 0.05], [0, 0, 0], [0.05, 0.12, 0.05]);
  } else {
    // a fish
    mesh(ball(), gloss('#ff9a6a', 0.25), inside, [-0.05, 0, 0], [0, 0, 0], [0.42, 0.26, 0.15]);
    mesh(ball(), gloss('#ffc89a', 0.25), inside, [0.4, 0.13, 0], [0, 0, 0.7], [0.2, 0.09, 0.05]);
    mesh(ball(), gloss('#ffc89a', 0.25), inside, [0.4, -0.13, 0], [0, 0, -0.7], [0.2, 0.09, 0.05]);
    mesh(ball(), gloss('#2a1830', 0.2), inside, [-0.26, 0.07, 0.12], [0, 0, 0], [0.05, 0.05, 0.05]);
  }
  pack(inside);
  mesh(ball(), glass, g).castShadow = false;
  mesh(ball(), gloss('#ffffff', 0.1), g, [-0.42, 0.5, 0.68], [0, 0, 0.6], [0.16, 0.09, 0.05]);
  const shine = glowSprite(color, 3.1, 0.42);
  g.add(shine);
  return { g, inside, y: p[1] };
}

/** a jar on the floor, full of dreams that were caught tonight */
function dreamJar(cat: Cat, parts: THREE.Object3D[], p: P3) {
  const g = group(cat.root, parts, p, [0, -0.3, 0]);
  const glass = mat('mnJarG', () => new THREE.MeshPhysicalMaterial({ color: '#d4fff4', transparent: true, opacity: 0.24, roughness: 0.03, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }));
  const body = group(g, parts);
  mesh(once('mnJarLid', () => lathe(smoothProf([[0.001, 0.09], [0.13, 0.085], [0.15, 0.06], [0.15, -0.02], [0.13, -0.05], [0.001, -0.05]], 20), 28)), gloss('#c98f56', 0.75), body, [0, 0.56, 0]);
  mesh(flatRing(0.148, 0.02, 32), felt('#ff9f8a'), body, [0, 0.47, 0]);
  for (const s of [1, -1]) mesh(ball(), felt('#ff9f8a'), body, [0.05 * s, 0.46, 0.16], [0, 0, 0.45 * s], [0.055, 0.032, 0.02]);
  mesh(ball(), felt('#ff7f6a'), body, [0, 0.46, 0.168], [0, 0, 0], [0.022, 0.022, 0.018]);
  mesh(once('mnJarFoot', () => lathe(smoothProf([[0.001, 0], [0.2, 0.0], [0.215, 0.02], [0.2, 0.035], [0.001, 0.035]], 14), 36)), gloss('#4fd6b8', 0.2), body);
  mesh(star5(), gold(), body, [0, 0.2, 0.232], [-0.05, 0, 0.1], [1.1, 1.1, 0.7]);
  pack(body);
  mesh(once('mnJar', () => lathe(smoothProf([[0.19, 0.02], [0.235, 0.1], [0.235, 0.3], [0.2, 0.4], [0.14, 0.45], [0.14, 0.52]], 26), 40)), glass, g).castShadow = false;
  const swirl = embers(g, parts, { color: '#5affd0', hot: '#fffbe0', n: 22, radius: 0.13, height: 0.4, size: 0.036, speed: 0.2, swirl: 1.6 });
  g.children[g.children.length - 1].position.y = 0.05;
  const shine = glowSprite('#7affd8', 0.85, 0.5);
  shine.position.y = 0.24;
  g.add(shine);
  const star = mesh(star5(), lit('#ffe27a', 1), g, [0, 0.24, 0], [0, 0, 0], [1.5, 1.5, 1.4]);
  return (t: number) => {
    swirl(t);
    star.rotation.y = t * 0.9;
    star.position.set(Math.sin(t * 0.8) * 0.05, 0.24 + Math.sin(t * 1.4) * 0.05, 0);
    shine.material.opacity = 0.42 + Math.sin(t * 1.9) * 0.12;
  };
}

const dreamCatcher: SkinBuilder = (cat, parts) => {
  const [light, main, deep] = ['#bff5e4', '#2fb7a2', '#11566a'];
  const thread = metal('#ffd98a', 0.25);
  const rope = mat('mnRope', () => {
    const t = make('mnRopeT', 128, (g, s) => {
      g.fillStyle = '#fff1d2';
      g.fillRect(0, 0, s, s);
      g.lineWidth = s * 0.12;
      g.strokeStyle = '#d9a86a';
      for (let i = -1; i < 3; i++) {
        g.beginPath();
        g.moveTo(-10, i * s * 0.5);
        g.lineTo(s + 10, i * s * 0.5 + s * 0.5);
        g.stroke();
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(60, 2);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
  });
  parts.push(bodyShell(cat, wears('mnCatchU', catcherWeave('mnCatchT', light, main, deep), { roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#d8fff4'), sheenRoughness: 0.5 }), 0.03, 0.98));
  hindParts(cat, parts, felt('#1a7a80', '#bff5e4'), felt('#ffe9c2', '#ffffff'));
  frontLegs(cat, parts, (g, side) => {
    mesh(cuff('mnCatSleeve', smoothProf([[0.115, 0.1], [0.135, 0.02], [0.16, -0.16], [0.196, -0.3], [0.19, -0.312]], 16)), wears('mnCatchS', catcherWeave('mnCatchT', light, main, deep), { roughness: 0.9 }), g);
    mesh(flatRing(0.194, 0.018, 36), felt('#ff9f8a'), g, [0, -0.305, 0]);
    // wraps of soft wool, a cord across, a bell
    for (let i = 0; i < 6; i++) mesh(flatRing(0.126 + (i % 2) * 0.005, 0.028, 28), felt(i % 3 === 1 ? '#4fd6b8' : '#ffe9c2', '#ffffff'), g, [0, -0.42 - i * 0.042, 0.004 * i], [0.06 * (i % 2 ? 1 : -1), 0, 0]);
    for (const k of [1, -1]) mesh(once('mnCord' + k, () => tube(Array.from({ length: 16 }, (_, i) => {
      const a = (i / 15) * Math.PI * 1.1 * k;
      return V(Math.sin(a) * 0.158, -0.42 - (i / 15) * 0.21, Math.cos(a) * 0.158);
    }), 0.009, 32, 5)), thread, g);
    mesh(ball(), gold(), g, [0.02 * side, -0.41, 0.172], [0, 0, 0], [0.03, 0.03, 0.03]);
    mesh(ball(), felt('#ffe9c2', '#ffffff'), g, [0, -0.715, 0.05], [0, 0, 0], [0.142, 0.105, 0.162]);
  });

  /* ---- a short cape over his shoulders, fringe all round ---- */
  const cape = group(cat.anchors.neck, parts, [0, 0.01, 0.06]);
  const d = drape({ arc: TAU * 0.985, path: [[0.38, 0.06], [0.6, 0.02], [0.75, -0.13], [0.81, -0.32], [0.85, -0.47]], folds: 11, amp: 0.045, nu: 110 });
  const capeT = () =>
    woven('mnCapeT', deep, (g, s) => {
      const f = g.createLinearGradient(0, 0, 0, s);
      f.addColorStop(0, '#0a3a5a');
      f.addColorStop(0.6, '#0f7480');
      f.addColorStop(1, '#17a08c');
      g.fillStyle = f;
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 24; i++) {
        const x = ((i + 0.5) / 24) * s;
        inShape(g, x, s * (i % 2 ? 0.52 : 0.36), 0.14, () => (i % 4 === 1 ? moonSign(g, s * 0.085, '#fff3c4') : drawStar(g, 0, 0, s * (i % 2 ? 0.09 : 0.06), s * 0.026, '#fff3c4', i % 2 ? 5 : 4)));
      }
      g.fillStyle = '#ffd98a';
      g.fillRect(0, s * 0.7, s, s * 0.016);
      g.fillRect(0, s * 0.9, s, s * 0.016);
      for (let i = 0; i < 30; i++) {
        const x = (i / 30) * s;
        g.fillStyle = i % 2 ? '#ff9f8a' : '#bff5e4';
        g.beginPath();
        g.moveTo(x, s * 0.88);
        g.lineTo(x + s / 60, s * 0.735);
        g.lineTo(x + s / 30, s * 0.88);
        g.fill();
      }
    });
  mesh(d.geo, mat('mnCapeM', () => new THREE.MeshPhysicalMaterial({ map: capeT(), vertexColors: true, roughness: 0.8, sheen: 0.3, sheenColor: new THREE.Color('#7affd8'), side: THREE.DoubleSide })), cape);
  mesh(tube(d.hem, 0.014, 160, 6), thread, cape);
  for (let i = 0; i < d.hem.length - 1; i += 2) {
    const p = d.hem[i];
    mesh(once('mnFringe', () => new THREE.CapsuleGeometry(0.012, 0.075, 3, 6).translate(0, -0.05, 0)), felt(i % 4 ? '#ffe9c2' : '#ff9f8a'), cape, at(p), [Math.cos(Math.atan2(p.x, p.z)) * -0.25, 0, Math.sin(Math.atan2(p.x, p.z)) * 0.25]);
  }
  mesh(once('mnCollar', () => lathe(smoothProf([[0.35, 0.0], [0.4, 0.05], [0.435, 0.02], [0.42, -0.035], [0.36, -0.05]], 18), 60)), felt('#ffe9c2', '#ffffff'), cape, [0, 0.035, 0]);
  pack(cape);
  // the clasp: a small catcher of its own
  const pin = group(cat.anchors.neck, parts, [0, -0.06, 0.785], [-0.5, 0, 0], 1.15);
  mesh(ringGeo(0.098, 0.017, 36), gold(), pin);
  mesh(web(0.092, 0.03, 8, 3, 0.0035), thread, pin);
  mesh(ball(), gloss('#7affd8', 0.05, { emissive: new THREE.Color('#4fffc8'), emissiveIntensity: 0.8 }), pin, [0, 0, 0.01], [0, 0, 0], [0.032, 0.032, 0.028]);
  for (const [x, l] of [[-0.05, 0.17], [0, 0.23], [0.05, 0.17]] as const) {
    mesh(once('mnPinS', () => new THREE.CylinderGeometry(0.003, 0.003, 0.05, 5).translate(0, -0.025, 0)), thread, pin, [x, -0.085, 0.005]);
    mesh(ball(), gloss('#ff9f8a', 0.2), pin, [x, -0.135, 0.008], [0, 0, 0], [0.014, 0.014, 0.014]);
    mesh(plume(l, 0.065), plumeMat('mnPlA', '#ffffff', '#5fe0c4', '#ffd98a'), pin, [x, -0.14, 0.008], [0.1, 0, x * 3]);
  }
  pack(pin);

  /* ---- the great hoop behind him ---- */
  const R = 1.18;
  const IN = 0.42;
  const N = 14;
  const ROWS = 5;
  const hoop = group(cat.root, parts, [0, 1.4, -0.75], [-0.06, 0, 0]);
  mesh(once('mnHoop', () => uvs(new THREE.TorusGeometry(R, 0.05, 14, 130), 1, 1)), rope, hoop);
  // twigs that grew round it
  for (const k of [0, 1]) mesh(once('mnTwig' + k, () => tube(Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * TAU;
    const w = a * 11 + k * Math.PI;
    return V(Math.sin(a) * (R + 0.062 * Math.cos(w)), Math.cos(a) * (R + 0.062 * Math.cos(w)), 0.062 * Math.sin(w));
  }), 0.013, 260, 6, true)), gloss('#7a5a8c', 0.5), hoop);
  mesh(web(R - 0.03, IN, N, ROWS, 0.0075), mat('mnThread', () => new THREE.MeshStandardMaterial({ color: '#fff0c4', emissive: '#ffd98a', emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.4 })), hoop);
  mesh(ringGeo(IN, 0.012, 60), thread, hoop);
  const stone = ['#7affd8', '#ffb0a0', '#ffe28a', '#b8c8ff'];
  for (let k = 1; k < ROWS; k++) for (let i = 0; i < N; i++) if ((i * 3 + k * 5) % 4 !== 1) mesh(ball(), gloss(stone[(i + k) % 4], 0.08, { emissive: new THREE.Color(stone[(i + k) % 4]), emissiveIntensity: 0.35 }), hoop, at(webNode(R - 0.03, IN, N, ROWS, k, i)), [0, 0, 0], [0.021, 0.021, 0.021]);
  // leaves and moonflowers along the top
  for (let i = 0; i < 22; i++) {
    const a = -1.25 + (i / 21) * 2.5;
    const s = i % 2 ? 1 : -1;
    mesh(once('mnLeaf', () => slab(6, 12, (u, v, side) => V((u - 0.5) * 0.1 * Math.sin(Math.PI * Math.min(1, v * 0.95 + 0.05)), v * 0.17, 0.03 * Math.sin(v * 3) + (side ? 0.004 : -0.004)))), gloss(i % 3 ? '#3fc49a' : '#8fe8b8', 0.4), hoop, [Math.sin(a) * (R + 0.02), Math.cos(a) * (R + 0.02), 0.04 * s], [0.3 * s, 0, -a + s * 0.9]);
  }
  for (const [a, k] of [[-0.95, 1], [0.95, 1], [-0.5, 0.8], [0.5, 0.8], [0, 1.25]] as const) {
    const f = new THREE.Vector3(Math.sin(a) * R, Math.cos(a) * R, 0.06);
    for (let i = 0; i < 6; i++) mesh(ball(), gloss('#fff6ea', 0.4), hoop, [f.x + Math.sin((i / 6) * TAU) * 0.05 * k, f.y + Math.cos((i / 6) * TAU) * 0.05 * k, f.z], [0, 0, -(i / 6) * TAU], [0.03 * k, 0.05 * k, 0.014]);
    mesh(ball(), lit('#ffd76a', 0.7), hoop, [f.x, f.y, f.z + 0.014], [0, 0, 0], [0.027 * k, 0.027 * k, 0.02]);
  }
  pack(hoop);
  // long feathers from the sides, each on its own cord
  const plumes: { g: THREE.Group; k: number }[] = [];
  for (const s of [1, -1] as const)
    [[1.62, 0.5], [1.86, 0.62], [2.1, 0.5]].forEach(([a, len], i) => {
      const f = group(hoop, parts, [Math.sin(a) * (R + 0.04) * s, Math.cos(a) * (R + 0.04), 0.02 + i * 0.02]);
      mesh(once('mnPlCord', () => new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6).translate(0, -0.07, 0)), thread, f);
      mesh(ball(), gloss(stone[i], 0.1), f, [0, -0.11, 0], [0, 0, 0], [0.03, 0.03, 0.03]);
      mesh(ball(), gold(), f, [0, -0.152, 0], [0, 0, 0], [0.021, 0.021, 0.021]);
      mesh(plume(len, 0.17), plumeMat(i === 1 ? 'mnPlB' : 'mnPlA2', '#fff6e2', i === 1 ? '#1f9f9c' : '#7aeacc', i === 1 ? '#ff9f8a' : '#ffd98a'), f, [0, -0.15, 0]);
      mesh(plume(len * 0.55, 0.11), plumeMat('mnPlC', '#ffffff', '#ffe9c2', '#4fd6b8'), f, [0.02 * s, -0.15, 0.02], [0, 0, 0.22 * s]);
      pack(f);
      plumes.push({ g: f, k: i + (s > 0 ? 0 : 1.6) });
    });
  // what was caught tonight
  const caught = [dreamBubble(hoop, parts, [-0.93, 0.42, 0.1], 0.13, 2, '#a8d8ff'), dreamBubble(hoop, parts, [0.94, 0.34, 0.1], 0.145, 1, '#ffc8e8'), dreamBubble(hoop, parts, [0.72, 0.8, 0.12], 0.095, 0, '#a8ffdc'), dreamBubble(hoop, parts, [-0.68, 0.84, 0.12], 0.095, 3, '#ffe2a0')];

  /* ---- a circlet of twigs with the moon on it ---- */
  const head = onHead(cat, parts);
  const pitch = (y: number) => 0.7 - 0.3 * Math.min(1, Math.abs(y) / 2.2) ** 1.4;
  for (const k of [0, 1, 2]) mesh(once('mnCirc' + k, () => tube(Array.from({ length: 70 }, (_, i) => {
    const y = (i / 70) * TAU - Math.PI;
    const w = y * 9 + (k / 3) * TAU;
    return headYP(y, pitch(y) + Math.sin(w) * 0.03, 0.022 + Math.cos(w) * 0.016);
  }), 0.014, 210, 6, true)), k === 1 ? thread : gloss('#7a5a8c', 0.5), head);
  for (let i = 0; i < 16; i++) {
    const y = -1.15 + (i / 15) * 2.3;
    if (Math.abs(y) < 0.24) continue;
    const p = headYP(y, pitch(y) + 0.03, 0.03);
    const leaf = mesh(once('mnLeafS', () => slab(5, 9, (u, v, side) => V((u - 0.5) * 0.075 * Math.sin(Math.PI * Math.min(1, v * 0.95 + 0.05)), v * 0.12, 0.025 * Math.sin(v * 3) + (side ? 0.004 : -0.004)))), gloss(i % 2 ? '#3fc49a' : '#8fe8b8', 0.4), head, at(p));
    leaf.quaternion.setFromUnitVectors(V(0, 1, 0), p.clone().sub(HEAD_MID).normalize().multiplyScalar(0.5).add(V(Math.sign(y) * 0.6, 0.7, 0)).normalize());
  }
  const brow = headYP(0, 0.72, 0.05);
  mesh(once('mnBrow', () => cutout(crescent(0.105), 0.02, 0.014, 24, 3)), gold(), head, at(brow), [-0.55, 0, H]);
  mesh(ball(), gloss('#eafff8', 0.03, { emissive: new THREE.Color('#7affd8'), emissiveIntensity: 0.6 }), head, [brow.x, brow.y + 0.035, brow.z + 0.015], [0, 0, 0], [0.043, 0.043, 0.04]);
  pack(head);

  /* ---- ribbon and a feather on his tail ---- */
  const wraps = [0.5, 0.57, 0.64, 0.71].map((u, i) => {
    const g = group(cat.tailGroup, parts);
    mesh(ringGeo(0.083, 0.02, 26), felt(i % 2 ? '#ff9f8a' : '#ffe9c2'), g);
    return { g, u };
  });
  const tip = group(cat.tailGroup, parts);
  mesh(ringGeo(0.085, 0.022, 26), gold(), tip);
  for (const s of [-1, 0, 1]) mesh(plume(0.3, 0.1), plumeMat('mnPlA2', '#fff6e2', '#7aeacc', '#ffd98a'), tip, [0.06 * s, -0.08, 0], [0, 0, 0.35 * s]);
  pack(tip);

  const jar = dreamJar(cat, parts, [0.98, 0, 0.34]);
  const dust = drift(cat.root, parts, { map: starDot(), colors: ['#a8ffe4', '#ffffff', '#ffe28a'], n: 20, inner: 0.7, radius: 1.3, height: 2.4, size: 0.09, speed: 0.09, swirl: 0.28, sway: 0.08, spin: 0.6 });
  return (t) => {
    jar(t);
    dust(t);
    behindHead(cat, hoop, 0.36, 0.78, 0.95);
    hoop.rotation.z = Math.sin(t * 0.5) * 0.035;
    for (const { g, k } of plumes) g.rotation.set(Math.sin(t * 1.3 + k) * 0.1, Math.sin(t * 0.9 + k * 2) * 0.35, Math.sin(t * 1.1 + k) * 0.08 - hoop.rotation.z);
    caught.forEach((b, i) => {
      b.g.position.y = b.y + Math.sin(t * 1.2 + i * 1.8) * 0.02;
      b.inside.rotation.y = Math.sin(t * 0.8 + i) * 0.8;
      b.inside.rotation.z = Math.sin(t * 0.6 + i * 2) * 0.2;
    });
    for (const { g, u } of wraps) onTail(cat, g, u);
    onTail(cat, tip, 0.8);
    pin.rotation.z = Math.sin(t * 1.4) * 0.04;
  };
};

/* ================================================================== */
/* 80%: the Dream Keeper                                                 */
/* ================================================================== */

const NIGHT = '#241a6e';
/** enamel of a night sky, gold wire between the plates, constellations drawn on it */
const keeperPlates = () =>
  make('mnKeepT', 1024, (g, s) => {
    const f = g.createLinearGradient(0, 0, 0, s);
    f.addColorStop(0, '#4a37b8');
    f.addColorStop(0.5, '#2c1f86');
    f.addColorStop(1, '#150e4c');
    g.fillStyle = f;
    g.fillRect(0, 0, s, s);
    const r = dice(27);
    for (let i = 0; i < 9; i++) {
      const x = r() * s;
      const y = r() * s;
      const d = g.createRadialGradient(x, y, 0, x, y, s * 0.2);
      d.addColorStop(0, 'rgba(176,123,255,.35)');
      d.addColorStop(1, 'rgba(176,123,255,0)');
      g.fillStyle = d;
      g.fillRect(0, 0, s, s);
    }
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.7})`;
      g.beginPath();
      const q = 0.9 + r() * 2;
      g.ellipse(r() * s, r() * s, q * 0.4, q, 0, 0, TAU);
      g.fill();
    }
    // constellations: a line from star to star
    for (let k = 0; k < 13; k++) {
      let x = (k / 13) * s + r() * 30;
      let y = s * (0.15 + r() * 0.7);
      const n = 4 + Math.floor(r() * 3);
      const pts: [number, number][] = [[x, y]];
      for (let i = 0; i < n; i++) pts.push([(x += 9 + r() * 16), (y += (r() - 0.5) * 120)]);
      g.strokeStyle = 'rgba(255,224,150,.8)';
      g.lineWidth = 2.6;
      g.beginPath();
      pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
      g.stroke();
      for (const [a, b] of pts) inShape(g, a, b, 0.3, () => drawStar(g, 0, 0, 21, 7, '#ffe9a8', 4));
    }
    // the seams of the plates, double, in gold
    const seam = (pts: [number, number][]) => {
      for (const [w, c] of [[15, 'rgba(8,4,40,.75)'], [9, '#c8902e'], [4, '#ffe7a0']] as const) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.lineJoin = 'round';
        g.beginPath();
        pts.forEach(([a, b], i) => (i ? g.lineTo(a * s, b * s) : g.moveTo(a * s, b * s)));
        g.stroke();
      }
    };
    for (const y of [0.3, 0.52, 0.74]) seam(Array.from({ length: 41 }, (_, i) => [i / 40, y + 0.028 * Math.cos((i / 40) * TAU * 5)] as [number, number]));
    for (let i = 0; i < 10; i++) seam([[(i + 0.5) / 10, 0.33], [(i + 0.5) / 10, 0.49]]);
    for (let i = 0; i < 10; i++) seam([[i / 10, 0.55], [i / 10, 0.71]]);
  });

const keeperFloor = () =>
  make('mnKeepF', 1024, (g, s) => {
    g.translate(s / 2, s / 2);
    g.shadowColor = '#b07bff';
    g.shadowBlur = 16;
    const ring = (r: number, w: number, c: string) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, r * s, 0, TAU);
      g.stroke();
    };
    ring(0.47, 6, '#c9a4ff');
    ring(0.44, 2.5, '#f4e2ff');
    ring(0.33, 5, '#c9a4ff');
    ring(0.2, 3, '#f4e2ff');
    for (let i = 0; i < 12; i++) {
      g.save();
      g.rotate((i / 12) * TAU);
      // a keyhole, then a phase of the moon, by turns
      if (i % 2) {
        g.fillStyle = '#f4e2ff';
        g.beginPath();
        g.arc(0, -s * 0.392, s * 0.017, 0, TAU);
        g.fill();
        g.beginPath();
        g.moveTo(-s * 0.007, -s * 0.385);
        g.lineTo(s * 0.007, -s * 0.385);
        g.lineTo(s * 0.015, -s * 0.355);
        g.lineTo(-s * 0.015, -s * 0.355);
        g.fill();
      } else {
        g.fillStyle = '#ffe9b0';
        g.beginPath();
        g.arc(0, -s * 0.385, s * 0.026, 0, TAU);
        g.fill();
        g.globalCompositeOperation = 'destination-out';
        g.shadowBlur = 0;
        g.beginPath();
        g.arc(s * (0.008 + (i / 12) * 0.05), -s * 0.385, s * 0.024, 0, TAU);
        g.fill();
        g.globalCompositeOperation = 'source-over';
        g.shadowBlur = 16;
      }
      g.strokeStyle = 'rgba(201,164,255,.85)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, -s * 0.33);
      g.lineTo(s * 0.05, -s * 0.2);
      g.lineTo(0, -s * 0.24);
      g.lineTo(-s * 0.05, -s * 0.2);
      g.closePath();
      g.stroke();
      g.restore();
    }
    for (let i = 0; i < 72; i++) {
      g.save();
      g.rotate((i / 72) * TAU);
      g.fillStyle = '#e4ccff';
      g.fillRect(-1.5, -s * 0.468, 3, s * (i % 6 ? 0.012 : 0.026));
      g.restore();
    }
  });

/** a star with eight points, four of them long */
const nightStarGeo = () =>
  once('mnNightStar', () => {
    const s = new THREE.Shape();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const r = i % 2 ? 0.034 : i % 4 ? 0.062 : 0.105;
      if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r);
      else s.moveTo(0, r);
    }
    s.closePath();
    return cutout(s, 0.012, 0.014, 2, 2).translate(0, 0, -0.006);
  });

/** the key of the night: as tall as he is, a moon and a turning star in its bow */
function nightKey(parent: THREE.Object3D, parts: THREE.Object3D[]) {
  const g = group(parent, parts);
  const shine = metal('#ffd47a', 0.2);
  const cool = silver();
  mesh(once('mnKeyShaft', () => lathe(smoothProf([[0.001, 0.0], [0.03, 0.01], [0.045, 0.05], [0.032, 0.1], [0.03, 0.55], [0.034, 1.0], [0.05, 1.06], [0.036, 1.12], [0.034, 1.24]], 60), 24)), shine, g);
  for (const y of [0.42, 0.5, 0.58]) mesh(flatRing(0.04, 0.014, 24), gloss('#7a4fe0', 0.1), g, [0, y, 0]);
  for (const y of [0.38, 0.62, 0.98, 1.17]) mesh(flatRing(0.043, 0.012, 24), cool, g, [0, y, 0]);
  // its teeth: a skyline with a crescent cut out
  mesh(once('mnKeyBit', () => {
    const s = new THREE.Shape();
    s.moveTo(0.02, 0.06);
    s.lineTo(0.2, 0.06);
    s.lineTo(0.2, 0.12);
    s.lineTo(0.14, 0.12);
    s.lineTo(0.14, 0.17);
    s.lineTo(0.23, 0.17);
    s.lineTo(0.23, 0.24);
    s.lineTo(0.15, 0.24);
    s.lineTo(0.15, 0.29);
    s.lineTo(0.2, 0.29);
    s.lineTo(0.2, 0.35);
    s.lineTo(0.02, 0.35);
    s.closePath();
    const h = new THREE.Path();
    h.absarc(0.085, 0.205, 0.028, 0, TAU, true);
    s.holes.push(h);
    return cutout(s, 0.03, 0.01, 10, 2).translate(0, 0, -0.015);
  }), shine, g, [0, 0, 0], [0, Math.PI, 0]);
  // the bow: a ring of thorns, the moon that lies in it
  const bow = 1.47;
  mesh(ringGeo(0.245, 0.03, 60), shine, g, [0, bow, 0]);
  mesh(ringGeo(0.245, 0.012, 60), gloss('#7a4fe0', 0.1), g, [0, bow, 0.026]);
  for (let i = 0; i < 9; i++) {
    const a = -2.1 + (i / 8) * 4.2;
    const k = i === 4 ? 1.7 : i % 2 ? 0.85 : 1.15;
    mesh(once('mnKeySpike', () => new THREE.ConeGeometry(0.026, 0.11, 10).translate(0, 0.05, 0)), i % 2 ? cool : shine, g, [Math.sin(a) * 0.262, bow + Math.cos(a) * 0.262, 0], [0, 0, -a], [k, k, k]);
    if (!(i % 2)) mesh(ball(), gloss('#c79bff', 0.05, { emissive: new THREE.Color('#9a5cff'), emissiveIntensity: 0.7 }), g, [Math.sin(a) * 0.245, bow + Math.cos(a) * 0.245, 0.034], [0, 0, 0], [0.022, 0.022, 0.018]);
  }
  mesh(once('mnKeyMoon', () => cutout(crescent(0.17), 0.026, 0.016, 28, 3).translate(0, 0, -0.013)), cool, g, [0, bow - 0.02, 0], [0, 0, H]);
  pack(g);
  const star = group(g, parts, [0, bow + 0.05, 0]);
  mesh(nightStarGeo(), lit('#f0dcff', 1), star);
  const halo = glowSprite('#b98aff', 0.75, 0.6);
  halo.position.y = bow + 0.05;
  g.add(halo);
  return {
    g,
    tick: (t: number) => {
      star.rotation.y = t * 1.1;
      halo.material.opacity = 0.5 + 0.18 * Math.sin(t * 2.1);
    },
  };
}

/** a lock with clockwork that really runs, and light behind the keyhole */
function clockLock(parent: THREE.Object3D, parts: THREE.Object3D[], k: number) {
  const g = group(parent, parts, [0, 0, 0], [0, 0, 0], k);
  const rimG = metal('#ffd47a', 0.2);
  const plate = group(g, parts);
  mesh(once('mnLockB', () => lathe(smoothProf([[0.001, 0.1], [0.5, 0.075], [0.78, 0.03], [0.86, 0.0], [0.86, -0.05], [0.001, -0.06]], 30), 60).rotateX(H)), mat('mnLockM', () => new THREE.MeshPhysicalMaterial({ map: make('mnLockT', 512, (c, s) => {
    // (a lathe: the drawing goes from the middle at one side to the rim at the other)
    c.fillStyle = '#241a6e';
    c.fillRect(0, 0, s, s);
    const r = dice(8);
    for (let i = 0; i < 240; i++) {
      c.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.7})`;
      c.fillRect(r() * s, r() * s, 2, 2);
    }
  }), color: '#ffffff', metalness: 0.35, roughness: 0.25, clearcoat: 1 })), plate);
  mesh(once('mnLockR', () => new THREE.TorusGeometry(0.9, 0.09, 14, 72)), rimG, plate);
  mesh(ringGeo(0.62, 0.022, 60), silver(), plate, [0, 0, 0.075]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    // the hours are phases of the moon
    mesh(ball(), gloss(i % 3 ? '#8a6aff' : '#fff3c4', 0.1, { emissive: new THREE.Color(i % 3 ? '#6a3cff' : '#ffd76a'), emissiveIntensity: 0.4 }), plate, [Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.08], [0, 0, 0], i % 3 ? [0.036, 0.036, 0.03] : [0.058, 0.058, 0.045]);
    mesh(once('mnTick', () => new THREE.BoxGeometry(0.022, 0.1, 0.02)), rimG, plate, [Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0.055], [0, 0, -a]);
  }
  pack(plate);
  const cogs = ([[-0.36, 0.3, 14, 0.27, 1, '#e8b04a'], [0.33, 0.34, 11, 0.22, -1.27, '#eef0fb'], [0.38, -0.27, 14, 0.27, 1, '#d98a5a'], [-0.31, -0.35, 11, 0.22, -1.27, '#c9a4ff']] as const).map(([x, y, n, R, v, c]) => {
    const w = mesh(cog(n, R), metal(c, 0.25), g, [x, y, 0.07]);
    return { w, v };
  });
  const face = group(g, parts, [0, 0, 0.115]);
  mesh(once('mnEsc', () => lathe(smoothProf([[0.001, 0.05], [0.2, 0.045], [0.27, 0.02], [0.28, -0.02], [0.001, -0.02]], 18), 44).rotateX(H)), rimG, face);
  mesh(ringGeo(0.225, 0.016, 40), gloss('#7a4fe0', 0.1), face, [0, 0, 0.045]);
  for (let i = 0; i < 8; i++) mesh(once('mnEscP', () => new THREE.ConeGeometry(0.04, 0.12, 4).translate(0, 0.06, 0)), rimG, face, [Math.sin((i / 8) * TAU) * 0.26, Math.cos((i / 8) * TAU) * 0.26, 0], [0, 0, -(i / 8) * TAU], [1, 1, 0.5]);
  pack(face);
  const light = new THREE.MeshBasicMaterial({ color: '#e8ccff' });
  mesh(keyhole(0.13), light, face, [0, -0.0, 0.045]);
  const halo = glowSprite('#a86aff', 0.9, 0.6);
  halo.position.z = 0.2;
  g.add(halo);
  return {
    g,
    tick: (t: number) => {
      // it ticks: a step, and rest
      const step = Math.floor(t * 1.6) + Math.min(1, ((t * 1.6) % 1) * 4);
      for (const { w, v } of cogs) w.rotation.z = step * 0.22 * v;
      halo.material.opacity = 0.42 + 0.22 * Math.sin(t * 2);
      light.color.setHSL(0.76, 1, 0.84 + 0.08 * Math.sin(t * 2));
    },
  };
}

const dreamKeeper: SkinBuilder = (cat, parts) => {
  const enamel = () => mat('mnEnamel', () => new THREE.MeshPhysicalMaterial({ color: NIGHT, metalness: 0.45, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide, emissive: '#3a1fb0', emissiveIntensity: 0.16 }));
  const trim = metal('#ffd47a', 0.2);
  parts.push(bodyShell(cat, mat('mnKeepU', () => new THREE.MeshPhysicalMaterial({ map: keeperPlates(), metalness: 0.35, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1, emissiveMap: keeperPlates(), emissive: '#8a7ad8', emissiveIntensity: 0.3 })), 0.035, 0.97));
  hindParts(cat, parts, mat('mnKeepH', () => new THREE.MeshPhysicalMaterial({ map: keeperPlates(), metalness: 0.35, roughness: 0.3, clearcoat: 1 })), enamel());

  /* ---- belt with a bunch of keys ---- */
  const body = group(cat.anchors.body, parts);
  mesh(once('mnBelt', () => lathe(smoothProf([[0.69, 0.2], [0.715, 0.225], [0.715, 0.29], [0.695, 0.315]], 12), 80)), gloss('#5a26b8', 0.3), body);
  for (const y of [0.205, 0.31]) mesh(flatRing(0.708, 0.015, 90), trim, body, [0, y, 0]);
  for (let i = 0; i < 18; i++) {
    const p = onBody((i / 18) * TAU, 0.258, 0.06);
    mesh(star5(), trim, body, at(p), [0, (i / 18) * TAU, 0], [0.55, 0.55, 0.6]);
  }
  pack(body);
  const bunch = group(cat.anchors.body, parts, at(onBody(0.62, 0.2, 0.1)), [0, 0.62, 0]);
  mesh(ringGeo(0.07, 0.01, 30), silver(), bunch, [0, -0.05, 0]);
  const small = [-0.5, -0.15, 0.2, 0.5].map((r, i) => {
    const w = group(bunch, parts, [Math.sin(r) * 0.07, -0.05 - Math.cos(r) * 0.07, 0.01 * i]);
    const m = metal(['#ffd47a', '#eef0fb', '#e88a6a', '#c9a4ff'][i], 0.22);
    mesh(ringGeo(0.028, 0.008, 18), m, w, [0, -0.025, 0]);
    mesh(once('mnSKey', () => new THREE.CylinderGeometry(0.008, 0.008, 0.13, 8).translate(0, -0.115, 0)), m, w);
    mesh(once('mnSBit', () => new THREE.BoxGeometry(0.035, 0.012, 0.012)), m, w, [0.02, -0.165, 0]);
    mesh(once('mnSBit', () => new THREE.BoxGeometry(0.035, 0.012, 0.012)), m, w, [0.016, -0.14, 0]);
    pack(w);
    return { w, r };
  });

  /* ---- the lock on his heart ---- */
  const heart = group(cat.anchors.body, parts, [0, 0.7, 0.93], [-0.14, 0, 0]);
  const lock = clockLock(heart, parts, 0.2);
  // chains that lead from it over his shoulders
  const links = group(cat.anchors.body, parts);
  for (const s of [1, -1]) {
    chain(links, V(0.17 * s, 0.79, 0.91), V(0.56 * s, 0.87, 0.3), 0.05, 17, 0.026);
    chain(links, V(0.17 * s, 0.6, 0.93), V(0.66 * s, 0.6, 0.3), 0.07, 20, 0.02);
  }
  pack(links);

  /* ---- shoulders: three plates, a moon on top ---- */
  for (const s of [1, -1] as const) {
    const g = group(cat.anchors.body, parts, [0.5 * s, 0.82, 0.1], [0.1, 0, -0.62 * s]);
    [[0.25, 0.03], [0.225, 0.065], [0.19, 0.095]].forEach(([r, y], i) => {
      mesh(once(`mnPaul${r}`, () => new THREE.SphereGeometry(r, 34, 12, 0, TAU, 0, 1.25).scale(1, 0.72, 1.12)), enamel(), g, [0.055 * s * (2 - i) - 0.05 * s, y - 0.09, 0], [0, 0, -0.2 * s * (2 - i)]);
      mesh(once(`mnPaulR${r}`, () => {
        const c = Array.from({ length: 40 }, (_, k) => V(Math.sin((k / 40) * TAU) * r * Math.sin(1.25), r * 0.72 * Math.cos(1.25), Math.cos((k / 40) * TAU) * r * Math.sin(1.25) * 1.12));
        return tube(c, 0.013, 80, 7, true);
      }), trim, g, [0.055 * s * (2 - i) - 0.05 * s, y - 0.09, 0], [0, 0, -0.2 * s * (2 - i)]);
    });
    mesh(once('mnPaulM', () => cutout(crescent(0.12), 0.024, 0.014, 26, 3).translate(0, 0, -0.012)), silver(), g, [-0.05 * s, 0.215, 0], [0, 0, H]);
    mesh(ball(), gloss('#c79bff', 0.05, { emissive: new THREE.Color('#9a5cff'), emissiveIntensity: 0.8 }), g, [-0.05 * s, 0.23, 0], [0, 0, 0], [0.042, 0.042, 0.042]);
    for (let i = 0; i < 5; i++) mesh(ball(), trim, g, [Math.sin(-0.9 + i * 0.45) * 0.2 * s + 0.0, 0.02, Math.cos(-0.9 + i * 0.45) * 0.23], [0, 0, 0], [0.016, 0.016, 0.016]);
    pack(g);
  }

  /* ---- a cloak: night outside, dawn inside ---- */
  const cloak = group(cat.anchors.neck, parts, [0, 0, -0.03]);
  const d = drape({ arc: 3.9, path: [[0.4, 0.05], [0.6, -0.12], [0.8, -0.42], [0.97, -0.72], [1.14, -0.875], [1.34, -0.915]], folds: 8, amp: 0.085 });
  const sky = mat('mnKeepC', () => {
    const t = make('mnKeepCT', 1024, (g, s) => {
      const f = g.createLinearGradient(0, 0, 0, s);
      f.addColorStop(0, '#0d0638');
      f.addColorStop(0.5, '#24117a');
      f.addColorStop(1, '#5a26b8');
      g.fillStyle = f;
      g.fillRect(0, 0, s, s);
      const r = dice(41);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.8})`;
        g.beginPath();
        const q = 1 + r() * r() * 3.4;
        g.ellipse(r() * s, r() * s, q * 0.34, q, 0, 0, TAU);
        g.fill();
      }
      for (let i = 0; i < 34; i++) inShape(g, r() * s, r() * s * 0.78, 0.3, () => drawStar(g, 0, 0, 18 + r() * 16, 5, '#ffe9a8', 4));
      // all the phases of the moon along the hem
      for (let i = 0; i < 24; i++)
        inShape(g, ((i + 0.5) / 24) * s, s * 0.862, 0.27, () => {
          const R = s * 0.042;
          g.fillStyle = '#ffeeb4';
          g.beginPath();
          g.arc(0, 0, R, 0, TAU);
          g.fill();
          // the dark side slides over it
          g.clip();
          g.fillStyle = '#4a1fa4';
          g.beginPath();
          g.arc((((i % 8) + 0.5) / 4 - 1) * R * 2.1, 0, R * 1.04, 0, TAU);
          g.fill();
        });
      g.fillStyle = '#ffd47a';
      g.fillRect(0, s * 0.925, s, s * 0.012);
      g.fillRect(0, s * 0.8, s, s * 0.008);
    });
    return new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.16, vertexColors: true, roughness: 0.6, sheen: 0.25, sheenColor: new THREE.Color('#b98aff'), side: THREE.FrontSide });
  });
  mesh(d.geo, sky, cloak);
  mesh(d.geo, mat('mnKeepCI', () => new THREE.MeshPhysicalMaterial({ color: '#f0a8d8', vertexColors: true, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color('#ffe9c2'), side: THREE.BackSide })), cloak);
  for (const e of [d.left, d.right]) mesh(tube(e, 0.024, 50, 8), trim, cloak);
  mesh(tube(d.hem, 0.018, 170, 6), trim, cloak);
  // a high collar that stands up round his neck
  mesh(once('mnKeepCo', () => slab(60, 10, (u, v, side) => {
    const a = (u - 0.5) * 3.7;
    const r = 0.44 + 0.2 * v + (side ? 0.012 : -0.012);
    return V(Math.sin(a) * r, -0.05 + v * (0.34 + 0.1 * Math.cos(a) ** 2) * (1 - 0.62 * Math.abs(u * 2 - 1) ** 3), -Math.cos(a) * r);
  })), enamel(), cloak);
  mesh(once('mnKeepCE', () => tube(Array.from({ length: 50 }, (_, i) => {
    const u = i / 49;
    const a = (u - 0.5) * 3.7;
    return V(Math.sin(a) * 0.64, -0.05 + (0.34 + 0.1 * Math.cos(a) ** 2) * (1 - 0.62 * Math.abs(u * 2 - 1) ** 3), -Math.cos(a) * 0.64);
  }), 0.018, 90, 7)), trim, cloak);
  pack(cloak);

  /* ---- gauntlets and boots ---- */
  frontLegs(cat, parts, (g, side) => {
    mesh(cuff('mnKeepArm', smoothProf([[0.12, 0.26], [0.14, 0.05], [0.142, -0.2], [0.13, -0.36]], 14)), mat('mnKeepArmM', () => new THREE.MeshPhysicalMaterial({ map: make('mnKeepArmT', 512, (c, s) => {
      c.fillStyle = '#2c1f86';
      c.fillRect(0, 0, s, s);
      const [nx, ny] = [8, 7];
      for (let y = -1; y <= ny; y++)
        for (let x = -1; x <= nx; x++) {
          const cx = ((x + (y % 2 ? 0.5 : 0)) / nx) * s;
          const cy = ((y + 0.5) / ny) * s;
          const [w, h] = [s / nx / 2, s / ny];
          const d = c.createRadialGradient(cx, cy, 0, cx, cy, h);
          d.addColorStop(0, '#5f48d8');
          d.addColorStop(1, 'rgba(26,14,90,0)');
          c.fillStyle = d;
          c.beginPath();
          c.moveTo(cx, cy - h);
          c.lineTo(cx + w, cy);
          c.lineTo(cx, cy + h);
          c.lineTo(cx - w, cy);
          c.closePath();
          c.fill();
          c.strokeStyle = '#d9a648';
          c.lineWidth = 3;
          c.stroke();
          drawStar(c, cx, cy, 15, 5, '#ffe9a8', 4);
        }
    }), roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#b98aff'), side: THREE.DoubleSide })), g);
    mesh(flatRing(0.143, 0.012, 34), trim, g, [0, -0.02, 0]);
    [[0.2, -0.28], [0.176, -0.4], [0.158, -0.51]].forEach(([r, y]) => {
      mesh(cuff(`mnGaunt${r}`, smoothProf([[r, 0], [r * 0.86, -0.07], [r * 0.78, -0.15]], 10), 32), enamel(), g, [0, y, 0]);
      mesh(flatRing(r, 0.013, 36), trim, g, [0, y, 0]);
    });
    mesh(once('mnGauntM', () => cutout(crescent(0.055), 0.012, 0.008, 18, 2)), silver(), g, [0, -0.45, 0.16], [0.1, 0, H]);
    mesh(ball(), enamel(), g, [0, -0.715, 0.05], [0, 0, 0], [0.146, 0.108, 0.166]);
    for (const x of [-0.055, 0, 0.055]) mesh(ball(), trim, g, [x, -0.72, 0.19 - Math.abs(x) * 0.4], [0, 0, 0], [0.028, 0.03, 0.036]);
    mesh(flatRing(0.142, 0.014, 34), trim, g, [0, -0.655, 0.02], [0.12, 0, 0]);
    mesh(ball(), gloss('#c79bff', 0.05, { emissive: new THREE.Color('#9a5cff'), emissiveIntensity: 0.8 }), g, [0.0 * side, -0.35, 0.165], [0, 0, 0], [0.026, 0.026, 0.022]);
  });

  /* ---- a crown like a night watch: a band, a moon standing on it, a star between its horns ---- */
  const head = onHead(cat, parts);
  const pitch = (y: number) => 0.72 - 0.3 * Math.min(1, Math.abs(y) / 2.2) ** 1.4;
  const line = (lift: number, off: number) => Array.from({ length: 76 }, (_, i) => {
    const y = (i / 76) * TAU - Math.PI;
    return headYP(y, pitch(y) + lift, off);
  });
  mesh(once('mnKeepBand', () => slab(90, 6, (u, v, side) => {
    const y = u * TAU - Math.PI;
    return headYP(y, pitch(y) - 0.06 + 0.12 * v, side ? 0.034 : 0.004);
  })), enamel(), head);
  for (const l of [-0.065, 0.065]) mesh(once('mnKeepBL' + l, () => tube(line(l, 0.03), 0.014, 150, 7, true)), trim, head);
  for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    const y = i * 0.24;
    const p = headYP(y, pitch(y), 0.044);
    mesh(ball(), gloss('#c79bff', 0.05, { emissive: new THREE.Color('#9a5cff'), emissiveIntensity: 0.7 }), head, at(p), [0, 0, 0], [0.028, 0.028, 0.022]);
  }
  pack(head);
  const crest = group(head, parts, at(headYP(0, 0.8, 0.05)), [-0.32, 0, 0]);
  mesh(once('mnCrest', () => cutout(crescent(0.29), 0.032, 0.022, 40, 4).translate(0, 0, -0.016)), silver(), crest, [0, 0.27, 0], [0, 0, H]);
  mesh(once('mnCrestL', () => new THREE.TorusGeometry(0.29, 0.012, 7, 60, TAU - 1.9).rotateZ(0.95)), trim, crest, [0, 0.27, 0.022], [0, 0, H]);
  mesh(once('mnCrestF', () => lathe(smoothProf([[0.001, 0.06], [0.05, 0.05], [0.075, 0.0], [0.05, -0.05], [0.001, -0.06]], 14), 24)), trim, crest, [0, 0.0, 0.05]);
  mesh(keyhole(0.036), new THREE.MeshBasicMaterial({ color: '#5a26b8' }), crest, [0, -0.004, 0.118]);
  for (const [a, k] of [[-0.75, 0.8], [-0.38, 1], [0.38, 1], [0.75, 0.8]] as const) mesh(ball(), gloss('#c79bff', 0.05, { emissive: new THREE.Color('#9a5cff'), emissiveIntensity: 0.7 }), crest, [Math.sin(a) * 0.235, 0.27 - Math.cos(a) * 0.235, 0.036], [0, 0, 0], [0.024 * k, 0.024 * k, 0.018]);
  pack(crest);
  const nightStar = group(crest, parts, [0, 0.42, 0]);
  mesh(nightStarGeo(), lit('#fff3c4', 1), nightStar, [0, 0, 0], [0, 0, 0], [1.25, 1.25, 1.25]);
  const starGlow = glowSprite('#ffe9a8', 0.6, 0.7);
  starGlow.position.y = 0.42;
  crest.add(starGlow);

  /* ---- the key, the shield and the light on the floor ---- */
  const hold = group(cat.root, parts, [-0.9, 0.02, 0.42], [0, 0.3, 0.07], 1.06);
  const key = nightKey(hold, parts);
  const shield = group(cat.root, parts, [0.9, 0.44, 0.4], [-0.12, 0.42, 0.06]);
  const shieldLock = clockLock(shield, parts, 0.4);
  const mark = floorLight(cat, parts, keeperFloor(), '#c9a4ff', 3.1);
  const wisps = embers(cat.root, parts, { color: '#a86aff', hot: '#fff0ff', n: 26, radius: 1.15, height: 2.3, size: 0.034, speed: 0.13, swirl: 0.6 });
  return (t) => {
    lock.tick(t);
    shieldLock.tick(t + 0.3);
    key.tick(t);
    wisps(t);
    mark.rotation.z = t * 0.12;
    hold.position.y = 0.05 + Math.sin(t * 1.3) * 0.03;
    shield.position.y = 0.47 + Math.sin(t * 1.3 + 2) * 0.025;
    nightStar.rotation.y = t * 1.2;
    nightStar.position.y = 0.42 + Math.sin(t * 1.8) * 0.015;
    starGlow.material.opacity = 0.55 + 0.2 * Math.sin(t * 2.4);
    small.forEach(({ w, r }, i) => (w.rotation.z = r * 0.6 + Math.sin(t * 1.7 + i) * 0.12));
  };
};

/* ================================================================== */
/* 100%: the Dream Legend                                                */
/* ================================================================== */

/** a piece of night sky that you look through, not at: the stars stay where they are when he moves */
const deepSky = (key: string, tint: [string, string, string]) =>
  mat(key, () => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#0d0830', roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color('#8a7aff'), sheenRoughness: 0.4 });
    const uT = { value: 0 };
    m.userData.uT = uT;
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = uT;
      s.uniforms.uA = { value: new THREE.Color(tint[0]) };
      s.uniforms.uB = { value: new THREE.Color(tint[1]) };
      s.uniforms.uC = { value: new THREE.Color(tint[2]) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSky;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSky = position;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vSky; uniform float uT; uniform vec3 uA, uB, uC;
          float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
          float stars(vec3 p, float cut){ vec3 i = floor(p), f = fract(p) - 0.5; float h = h3(i);
            return step(cut, h) * smoothstep(0.34, 0.0, length(f)) * (0.55 + 0.45 * sin(uT * 2.0 + h * 400.0)); }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec3 q = vSky * 2.1 + vec3(uT * 0.05, uT * 0.03, 0.0);
          float a = n3(q + n3(q * 2.0) * 1.4), b = n3(q * 1.7 + 9.0 + a);
          vec3 neb = mix(uA, uB, smoothstep(0.25, 0.75, a));
          neb = mix(neb, uC, smoothstep(0.55, 0.85, b));
          totalEmissiveRadiance += neb * (0.16 + 0.62 * a * b * 1.6) + vec3(1.0, 0.95, 0.85) * (stars(vSky * 22.0, 0.95) + 0.8 * stars(vSky * 41.0 + 3.0, 0.965));`,
        );
    };
    return m;
  });

const legendFloor = () =>
  make('mnLegF', 1024, (g, s) => {
    g.translate(s / 2, s / 2);
    g.shadowColor = '#ffc84a';
    g.shadowBlur = 18;
    const ring = (r: number, w: number, c: string) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, r * s, 0, TAU);
      g.stroke();
    };
    ring(0.475, 7, '#ffd76a');
    ring(0.45, 2.5, '#fff3c4');
    ring(0.36, 3, '#ffd76a');
    ring(0.24, 5, '#ffe28a');
    // sun rays, long and short
    for (let i = 0; i < 24; i++) {
      g.save();
      g.rotate((i / 24) * TAU);
      g.fillStyle = i % 2 ? '#fff3c4' : '#ffd05a';
      g.beginPath();
      g.moveTo(-s * 0.02, -s * 0.24);
      g.lineTo(0, -s * (i % 2 ? 0.3 : 0.355));
      g.lineTo(s * 0.02, -s * 0.24);
      g.fill();
      g.restore();
    }
    for (let i = 0; i < 10; i++) {
      g.save();
      g.rotate((i / 10) * TAU);
      g.translate(0, -s * 0.405);
      if (i % 2) drawStar(g, 0, 0, s * 0.03, s * 0.012, '#fff8dc', 4);
      else {
        // a paw
        g.fillStyle = '#ffe28a';
        for (const [x, y, rx, ry] of [[0, 9, 13, 10], [-14, -5, 5, 7], [-5, -12, 5, 7], [5, -12, 5, 7], [14, -5, 5, 7]]) {
          g.beginPath();
          g.ellipse(x, y, rx, ry, 0, 0, TAU);
          g.fill();
        }
      }
      g.restore();
    }
  });

/** a trail of light behind something that goes round */
function comet(cat: Cat, parts: THREE.Object3D[], R: number, tilt: [number, number], speed: number, color: string, hot: string) {
  const g = group(cat.root, parts, [0, 0.95, 0], [tilt[0], 0, tilt[1]]);
  const spin = group(g, parts);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uA: { value: new THREE.Color(color) }, uB: { value: new THREE.Color(hot) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uA, uB; varying vec2 vUv;
      void main(){ float k = pow(vUv.x, 2.2); gl_FragColor = vec4(mix(uA, uB, k), k * 0.9);
        #include <colorspace_fragment>
      }`,
  });
  const ARC = 2.6;
  const tail = mesh(once(`mnTrail${R}`, () => {
    const pts = Array.from({ length: 40 }, (_, i) => V(Math.sin((i / 39) * ARC) * R, 0, Math.cos((i / 39) * ARC) * R));
    return quill(pts, 0.03, (u) => 0.12 + u * 0.88, 90, 7);
  }), m, spin);
  tail.castShadow = false;
  tail.frustumCulled = false;
  const star = mesh(star5(), lit(hot, 1.1), spin, [Math.sin(ARC) * R, 0, Math.cos(ARC) * R], [0, 0, 0], [1.25, 1.25, 1.25]);
  const halo = glowSprite(color, 0.4, 0.9);
  halo.position.copy(star.position);
  spin.add(halo);
  return (t: number) => {
    spin.rotation.y = t * speed;
    star.rotation.set(t * 1.3, t * 2, 0);
  };
}

const dreamLegend: SkinBuilder = (cat, parts) => {
  const shine = metal('#ffd45e', 0.16);
  const pearl = gloss('#fffaf0', 0.18, { sheen: 0.6, sheenColor: new THREE.Color('#ffd9f4') });
  const night = deepSky('mnLegSky', ['#3a2bd8', '#8a3ad0', '#ff7ac8']);
  const ruby = (c: string) => gloss(c, 0.03, { emissive: new THREE.Color(c), emissiveIntensity: 0.55 });

  /* ---- the coat: night sky, white and gold in front ---- */
  parts.push(bodyShell(cat, night, 0.03, 0.98));
  hindParts(cat, parts, night, pearl);
  const body = group(cat.anchors.body, parts);
  // a waistcoat of white silk, open to both sides
  const edge = (y: number) => 0.62 - 0.32 * y + 0.12 * Math.sin(y * 5);
  mesh(once('mnLegVest', () => slab(26, 22, (u, v, side) => {
    const y = 0.02 + v * 0.93;
    return onBody((u - 0.5) * 2 * edge(y), y, side ? 0.055 : 0.03);
  })), mat('mnLegVestM', () => new THREE.MeshPhysicalMaterial({ map: make('mnLegVestT', 512, (g, s) => {
    g.fillStyle = '#fffaf0';
    g.fillRect(0, 0, s, s);
    // damask: moons and sprigs, tone on tone
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 9; x++) {
        const cx = ((x + (y % 2) / 2) / 9) * s + 14;
        const cy = (y / 9) * s + 26;
        g.fillStyle = 'rgba(232,186,96,.55)';
        if ((x + y) % 2) drawStar(g, cx, cy, 13, 4.5, 'rgba(236,190,96,.7)', 8);
        else {
          g.beginPath();
          g.arc(cx, cy, 12, 0.7, TAU - 0.7);
          g.arc(cx + 7, cy, 9, TAU - 1.05, 1.05, true);
          g.fill();
        }
      }
  }), roughness: 0.4, sheen: 1, sheenColor: new THREE.Color('#ffe9c2'), clearcoat: 0.4 })), body);
  for (const s of [1, -1]) {
    mesh(once('mnLegEdge' + s, () => tube(Array.from({ length: 26 }, (_, i) => {
      const y = 0.02 + (i / 25) * 0.93;
      return onBody(s * edge(y), y, 0.052);
    }), 0.026, 60, 9)), shine, body);
    // golden scrollwork beside it
    for (let i = 0; i < 5; i++) {
      const y = 0.16 + i * 0.155;
      const a = s * (edge(y) + 0.17);
      const p = onBody(a, y, 0.045);
      mesh(once('mnCurl', () => tube(Array.from({ length: 22 }, (_, k) => {
        const w = (k / 21) * 4.6;
        const q = 0.066 * (1 - k / 28);
        return V(Math.cos(w) * q, Math.sin(w) * q, 0);
      }), 0.009, 40, 6)), shine, body, at(p), [0, a, s > 0 ? 0 : Math.PI]);
      mesh(ball(), ruby(['#ff7ac8', '#7ad8ff', '#ffe27a', '#a8ff9a', '#c79bff'][i]), body, at(p), [0, a, 0], [0.022, 0.022, 0.016]);
    }
  }
  // buttons: the moon from new to full
  for (let i = 0; i < 4; i++) {
    const p = onBody(0, 0.2 + i * 0.16, 0.065);
    mesh(once('mnBtn', () => lathe(smoothProf([[0.001, 0.02], [0.03, 0.016], [0.042, 0.004], [0.04, -0.008], [0.001, -0.008]], 12), 24).rotateX(H)), shine, body, at(p), [-0.1, 0, 0]);
    mesh(ball(), i === 3 ? lit('#fff8dc', 0.7) : pearl, body, [p.x - 0.022 + i * 0.0073, p.y, p.z + 0.018], [0, 0, 0], [0.012 + i * 0.006, 0.028, 0.01]);
  }
  mesh(flatRing(0.688, 0.026, 90), shine, body, [0, 0.1, 0]);
  pack(body);

  /* ---- a collar of cloud with the full moon as its clasp ---- */
  const cloud = group(cat.anchors.neck, parts, [0, -0.05, 0]);
  const loop = (R: number, y: number, dip: number) => Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * TAU;
    return V(Math.sin(a) * R, y - dip * Math.max(0, Math.cos(a)), Math.cos(a) * R + 0.17 * Math.max(0, Math.cos(a)));
  });
  mesh(once('mnLegFur', () => furGeo(loop(0.5, 0.05, 0.1), 0.115, { n: 760, len: 0.1, closed: true, seed: 4 })), furMat('mnLeg', '#fffdf6', '#ffd9f4'), cloud);
  const clasp = group(cat.anchors.neck, parts, [0, -0.14, 0.82], [-0.22, 0, 0]);
  mesh(once('mnClaspM', () => lathe(smoothProf([[0.001, 0.075], [0.07, 0.06], [0.105, 0.02], [0.108, -0.02], [0.001, -0.02]], 18), 40).rotateX(H)), mat('mnClaspMM', () => new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd668', emissiveIntensity: 0.75, roughness: 0.35 })), clasp);
  mesh(ringGeo(0.115, 0.02, 44), shine, clasp);
  for (let i = 0; i < 12; i++) mesh(once('mnClaspR', () => new THREE.ConeGeometry(0.02, 0.075, 4).translate(0, 0.03, 0)), shine, clasp, [Math.sin((i / 12) * TAU) * 0.128, Math.cos((i / 12) * TAU) * 0.128, 0], [0, 0, -(i / 12) * TAU], i % 2 ? [0.8, 0.8, 0.6] : [1.2, 1.35, 0.7]);
  for (const [x, l] of [[-0.075, 0], [0, 0.05], [0.075, 0]] as const) {
    mesh(once('mnDropC', () => new THREE.CylinderGeometry(0.005, 0.005, 0.1, 6).translate(0, -0.05, 0)), shine, clasp, [x, -0.11 - l * 0.4, 0]);
    mesh(once('mnDrop', () => lathe(smoothProf([[0.001, 0.05], [0.012, 0.03], [0.026, -0.01], [0.018, -0.035], [0.001, -0.042]], 16), 18)), ruby(x < 0 ? '#ff7ac8' : x > 0 ? '#7ad8ff' : '#ffe27a'), clasp, [x, -0.25 - l * 0.4, 0]);
  }
  pack(clasp);

  /* ---- the cloak ---- */
  const cloak = group(cat.anchors.neck, parts, [0, 0, -0.03]);
  const d = drape({ arc: 4.1, path: [[0.42, 0.05], [0.62, -0.12], [0.84, -0.42], [1.02, -0.72], [1.22, -0.88], [1.5, -0.92]], folds: 8, amp: 0.09, nu: 96 });
  const inside = mat('mnLegIn', () => new THREE.MeshPhysicalMaterial({ color: '#ffe0a0', vertexColors: true, roughness: 0.35, sheen: 1, sheenColor: new THREE.Color('#fff8e0'), side: THREE.BackSide, emissive: '#ffb84a', emissiveIntensity: 0.15 }));
  mesh(d.geo, deepSky('mnLegCloak', ['#2a2ac8', '#6a2fd0', '#ff8ac0']), cloak);
  mesh(d.geo, inside, cloak);
  for (const e of [d.left, d.right]) mesh(tube(e, 0.028, 50, 8), shine, cloak);
  mesh(tube(d.hem, 0.022, 180, 7), shine, cloak);
  for (let i = 4; i < d.hem.length - 3; i += 4) {
    const p = d.hem[i].clone().add(V(0, 0.05, 0));
    mesh(star5(), shine, cloak, [p.x * 1.0, p.y + 0.02, p.z], [-0.9 * Math.cos(Math.atan2(p.x, p.z)), Math.atan2(p.x, p.z), 0], [0.9, 0.9, 0.7]);
  }
  pack(cloak);

  /* ---- boots and cuffs ---- */
  frontLegs(cat, parts, (g, side) => {
    mesh(cuff('mnLegSl', smoothProf([[0.12, 0.28], [0.145, 0.05], [0.158, -0.18], [0.186, -0.32]], 14)), night, g);
    mesh(cuff('mnLegCu', smoothProf([[0.2, -0.27], [0.215, -0.33], [0.19, -0.4], [0.165, -0.42]], 12), 34), pearl, g);
    for (const [r, y] of [[0.202, -0.272], [0.167, -0.418]]) mesh(flatRing(r, 0.014, 40), shine, g, [0, y, 0]);
    for (let i = 0; i < 8; i++) mesh(ball(), ruby(i % 2 ? '#ff7ac8' : '#7ad8ff'), g, [Math.sin((i / 8) * TAU) * 0.208, -0.335, Math.cos((i / 8) * TAU) * 0.208], [0, 0, 0], [0.018, 0.018, 0.018]);
    mesh(cuff('mnLegBo', smoothProf([[0.15, -0.48], [0.138, -0.56], [0.134, -0.66]], 10), 30), pearl, g);
    mesh(flatRing(0.15, 0.016, 34), shine, g, [0, -0.48, 0]);
    mesh(ball(), pearl, g, [0, -0.715, 0.05], [0, 0, 0], [0.146, 0.108, 0.166]);
    mesh(flatRing(0.147, 0.012, 34), shine, g, [0, -0.745, 0.05], [0, 0, 0], [1, 1, 1.13]);
    mesh(star5(), shine, g, [0, -0.64, 0.165], [-0.7, 0, 0], [0.9, 0.9, 0.8]);
    // a tiny wing at each heel
    for (let i = 0; i < 3; i++) mesh(ball(), pearl, g, [0.145 * side, -0.58 + i * 0.035, -0.05 - i * 0.025], [0.7 + i * 0.25, 0, 0.3 * side], [0.016, 0.075 - i * 0.012, 0.03]);
  });

  /* ---- the full moon that rises behind him, and the rings of the planets round it ---- */
  const sky = group(cat.root, parts, [0, 1.6, -0.9]);
  const R = 1.13;
  const moon = mesh(once('mnDisc', () => {
    const g = lathe(smoothProf([[0.001, 0.1], [R * 0.6, 0.085], [R * 0.92, 0.04], [R, 0.0], [R * 0.9, -0.03], [0.001, -0.04]], 26), 90).rotateX(H);
    const p = g.getAttribute('position');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / R / 2 + 0.5, p.getY(i) / R / 2 + 0.5);
    return g;
  }), mat('mnDiscM', () => new THREE.MeshStandardMaterial({ map: moonFace(), emissiveMap: moonFace(), emissive: '#ffffff', emissiveIntensity: 0.62, roughness: 0.7 })), sky);
  moon.castShadow = false;
  const rays = group(sky, parts, [0, 0, -0.05]);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU;
    const k = i % 4 === 0 ? 1.55 : i % 2 ? 0.72 : 1.05;
    mesh(once('mnRay', () => new THREE.ConeGeometry(0.052, 0.24, 4, 1).translate(0, 0.12, 0).scale(1, 1, 0.3)), shine, rays, [Math.sin(a) * (R + 0.015), Math.cos(a) * (R + 0.015), 0], [0, 0, -a], [k * 0.8 + 0.2, k, 1]);
    if (i % 4 === 0) mesh(ball(), ruby(['#ff7ac8', '#7ad8ff', '#ffe27a', '#c79bff'][(i / 4) % 4]), rays, [Math.sin(a) * (R + 0.42), Math.cos(a) * (R + 0.42), 0], [0, 0, 0], [0.034, 0.034, 0.03]);
  }
  mesh(ringGeo(R + 0.012, 0.032, 110), shine, rays, [0, 0, 0.03]);
  pack(rays);
  const glow = glowSprite('#ffd46a', 3.3, 0.5);
  glow.position.z = -0.12;
  sky.add(glow);
  const orbits = ([[1.36, 0.62, 0.3, 0.5, ['#ff8f6a', '#ffd0a0', '#d85a3a'], 0.075], [1.48, -0.5, 0.42, -0.36, ['#6ac8ff', '#ffffff', '#3a8ae0'], 0.088], [1.27, 0.1, -0.62, 0.7, ['#b8f08a', '#f0ffc8', '#6ac05a'], 0.06]] as const).map(([r, x, z, v, c, size]) => {
    const tilt = group(sky, parts, [0, 0, 0.1], [x, z, 0]);
    mesh(ringGeo(r, 0.0085, 120), shine, tilt);
    const run = group(tilt, parts);
    const p = planet(run, [r, 0, 0], size, c as unknown as [string, string, string], size > 0.08 ? '#ffe9b0' : undefined);
    return { run, v, p };
  });

  /* ---- wings of dawn ---- */
  const beat = lightWings(cat, parts, 'mnLegW', ['#fff6d0', '#ffd46a', '#ff9ac8', '#a88aff'], ['#ffffff', '#fff0b8', '#ffd07a', '#ff9ac0'], { arm: shine, stone: '#ff9ad4', k: 1.04, y: -0.1, hot: '#fffdf0' });

  /* ---- a crown with worlds on its points ---- */
  const crown = group(cat.anchors.headTop, parts, [0, -0.09, 0.02], [-0.1, 0, 0]);
  mesh(once('mnCrown', () => lathe(smoothProf([[0.27, -0.02], [0.3, 0.02], [0.295, 0.1], [0.315, 0.17], [0.3, 0.165], [0.28, 0.1], [0.28, 0.02]], 26), 70)), shine, crown);
  mesh(once('mnCrownV', () => lathe(smoothProf([[0.27, 0.05], [0.265, 0.17], [0.2, 0.27], [0.09, 0.32], [0.001, 0.33]], 22), 50)), night, crown);
  mesh(flatRing(0.303, 0.02, 70), pearl, crown, [0, 0.0, 0]);
  const SPIRES = 8;
  const worlds: { g: THREE.Group; y: number; k: number }[] = [];
  const kinds: [string, string, string][] = [['#fff3c4', '#ffe08a', '#ffffff'], ['#ff8fb8', '#ffd0e0', '#e05a90'], ['#7ad8ff', '#e0f8ff', '#3a9ae0'], ['#c79bff', '#f0e0ff', '#8a5ae0'], ['#ffb46a', '#ffe0b0', '#e0803a'], ['#8ff0c0', '#e0fff0', '#3ac08a'], ['#ff9a8a', '#ffe0d0', '#e0604a'], ['#9ab0ff', '#e0e8ff', '#5a70e0']];
  for (let i = 0; i < SPIRES; i++) {
    const a = (i / SPIRES) * TAU;
    const tall = i === 0 ? 1.5 : i % 2 ? 0.85 : 1.1;
    mesh(once('mnSpire', () => {
      const s = new THREE.Shape();
      s.moveTo(-0.075, 0);
      s.quadraticCurveTo(-0.03, 0.06, 0, 0.2);
      s.quadraticCurveTo(0.03, 0.06, 0.075, 0);
      s.closePath();
      return cutout(s, 0.014, 0.01, 10, 2);
    }), shine, crown, [Math.sin(a) * 0.3, 0.15, Math.cos(a) * 0.3], [0.12 * Math.cos(a), a, -0.12 * Math.sin(a)], [1.15, tall, 1]);
    mesh(ball(), ruby(['#ff7ac8', '#7ad8ff'][i % 2]), crown, [Math.sin(a) * 0.308, 0.075, Math.cos(a) * 0.308], [0, 0, 0], [0.032, 0.04, 0.026]);
    mesh(ball(), pearl, crown, [Math.sin(a + 0.39) * 0.306, 0.07, Math.cos(a + 0.39) * 0.306], [0, 0, 0], [0.018, 0.018, 0.016]);
    const y = 0.15 + 0.2 * tall + 0.075;
    worlds.push({ g: planet(crown, [Math.sin(a) * 0.325, y, Math.cos(a) * 0.325], i === 0 ? 0.062 : 0.04, kinds[i], i === 2 || i === 5 ? '#fff0c0' : undefined), y, k: i });
  }
  pack(crown);
  const peak = glowSprite('#ffe9a8', 0.6, 0.6);
  peak.position.set(0, 0.52, 0.33);
  crown.add(peak);

  /* ---- his tail ends in a star, a ring of light round it ---- */
  const rings = [0.45, 0.62, 0.79].map((u, i) => {
    const g = group(cat.tailGroup, parts);
    mesh(ringGeo(0.088, 0.02, 30), shine, g);
    for (let k = 0; k < 6; k++) mesh(ball(), ruby(['#ff7ac8', '#7ad8ff', '#ffe27a'][i]), g, [Math.sin((k / 6) * TAU) * 0.104, Math.cos((k / 6) * TAU) * 0.104, 0], [0, 0, 0], [0.017, 0.017, 0.017]);
    pack(g);
    return { g, u };
  });
  const tip = group(cat.tailGroup, parts);
  const tipStar = mesh(star5(), lit('#fff3c4', 1.1), tip, [0, 0, 0.12], [0, 0, 0], [2, 2, 2.2]);
  const tipGlow = glowSprite('#ffd46a', 0.75, 0.8);
  tipGlow.position.z = 0.12;
  tip.add(tipGlow);

  const mark = floorLight(cat, parts, legendFloor(), '#ffd76a', 3.3);
  const c1 = comet(cat, parts, 1.28, [0.5, 0.16], 1.0, '#ff9ad4', '#fff8e0');
  const c2 = comet(cat, parts, 1.4, [0.42, -0.24], -0.74, '#7ad0ff', '#ffffff');
  const dust = drift(cat.root, parts, { map: starDot(), colors: ['#ffe28a', '#ffffff', '#ffb0e0'], n: 34, inner: 0.7, radius: 1.5, height: 2.7, size: 0.1, speed: 0.11, swirl: 0.3, sway: 0.08, spin: 0.7, add: true });
  const skies = [night, deepSky('mnLegCloak', ['#2a2ac8', '#6a2fd0', '#ff8ac0'])];
  return (t) => {
    for (const m of skies) m.userData.uT.value = t;
    beat(t);
    behindHead(cat, sky, 0.58, 0.95, 0.85);
    c1(t);
    c2(t + 1.4);
    dust(t);
    rays.rotation.z = t * 0.06;
    mark.rotation.z = -t * 0.1;
    glow.material.opacity = 0.44 + 0.08 * Math.sin(t * 1.4);
    for (const { run, v, p } of orbits) {
      run.rotation.z = t * v;
      p.rotation.y = t;
    }
    for (const { g, y, k } of worlds) {
      g.position.y = y + Math.sin(t * 1.6 + k * 1.1) * 0.014;
      g.rotation.y = t * 0.8 + k;
    }
    peak.material.opacity = 0.45 + 0.2 * Math.sin(t * 2.2);
    for (const { g, u } of rings) onTail(cat, g, u);
    onTail(cat, tip, 1);
    tipStar.rotation.z = t * 1.2;
    tipGlow.material.opacity = 0.65 + 0.2 * Math.sin(t * 3);
  };
};

export const MOON_SKINS: Partial<Record<SkinId, SkinBuilder>> = { dreamCatcher, dreamKeeper, dreamLegend };
export const MOONWEAR: Partial<Record<AccessoryId, AccessoryBuilder>> = { moonLantern, auroraWings };
