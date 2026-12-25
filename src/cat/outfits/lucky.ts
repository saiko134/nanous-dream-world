/** The lucky items: they only come out of the chests of the Dream Road, when nobody expects them. */
import * as THREE from 'three';
import type { AccessoryId } from '../../config/cosmetics';
import { H, V, cutout, dice, drift, frontLegs, group, hindParts, lathe, mat, onBody, type AccessoryBuilder } from '../dress';
import { beadGeo, embers, faceOut, glowSprite, gold, headPlate, headYP, lit, mesh, onHead, once, pack, quill, satin, slab, tube } from '../parts';
import { make } from '../textures';
import { onTail } from './gear';
import { bubbleDot, starDot } from './fabrics';

const TAU = Math.PI * 2;
const ball = beadGeo;
const gloss = (c: string, rough = 0.24, more: THREE.MeshPhysicalMaterialParameters = {}) => mat(`lk${c}${rough}${Object.keys(more).join('')}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.1, side: THREE.DoubleSide, ...more }));
const matte = (c: string, rough = 0.85) => mat(`lkM${c}${rough}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough, side: THREE.DoubleSide }));
const smoothProf = (prof: [number, number][], n = 30) => new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [Math.max(0.0005, p.x), p.y] as [number, number]);

const tailPinwheel: AccessoryBuilder = (cat, parts) => {
  const hold = group(cat.tailGroup, parts);
  mesh(once('lkClip', () => new THREE.TorusGeometry(0.086, 0.02, 9, 26)), gold(), hold);
  const g = group(hold, parts, [0, 0.1, 0]);
  mesh(once('lkStick', () => new THREE.CylinderGeometry(0.013, 0.013, 0.34, 10).translate(0, 0.15, 0)), gloss('#fff3e0', 0.4), g);
  const wheel = group(g, parts, [0, 0.33, 0.035]);
  const cols = ['#ff5f8f', '#ffc83a', '#4fb8ff', '#7fdc6a', '#b07bff', '#ff8a3a'];
  // a square of paper, folded to the middle
  const sail = once('lkSail', () =>
    slab(10, 10, (u, v, side) => {
      const a = u * 0.98;
      const r = 0.235 * v;
      const fold = Math.sin(v * Math.PI) * 0.07 * (1 - u);
      return V(Math.sin(a) * r, Math.cos(a) * r, fold + 0.04 * u * v + (side ? 0.004 : -0.004));
    }),
  );
  cols.forEach((c, i) => mesh(sail, gloss(c, 0.4), wheel, [0, 0, 0], [0, 0, (-i / 6) * TAU]));
  mesh(ball(), gold(), wheel, [0, 0, 0.045], [0, 0, 0], [0.032, 0.032, 0.026]);
  pack(wheel);
  return (t) => {
    onTail(cat, hold, 0.82);
    // gusts of wind
    wheel.rotation.z = -t * 5 - Math.sin(t * 0.8) * 4;
  };
};

const cucumberMask: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  // cool green cream, with room for his eyes and his nose
  const eye = (y: number, p: number) => Math.min(Math.hypot((y - 0.44) * 0.95, p - 0.13), Math.hypot((y + 0.44) * 0.95, p - 0.13));
  mesh(
    once('lkCream', () =>
      headPlate({
        yaw: [-1.12, 1.12],
        lo: (y) => -0.5 + 0.3 * Math.abs(y) ** 2,
        hi: (y) => 0.86 - 0.32 * Math.abs(y) ** 1.6,
        off: (y, p) => 0.022 + 0.006 * Math.sin(y * 31) * Math.sin(p * 27),
        thick: 0.03,
        nu: 96,
        nv: 56,
        skip: (y, p) => eye(y, p) < 0.37 || Math.hypot(y * 1.1, (p + 0.2) * 1.5) < 0.25,
      }),
    ),
    gloss('#a8e6a0', 0.35, { sheen: 0.5 }),
    head,
  );
  // two slices wait on his forehead
  const slice = make('lkSlice', 256, (g, s) => {
    g.translate(s / 2, s / 2);
    const d = g.createRadialGradient(0, 0, 0, 0, 0, s / 2);
    d.addColorStop(0, '#f2ffd8');
    d.addColorStop(0.75, '#c9f09a');
    d.addColorStop(0.9, '#7cc84a');
    d.addColorStop(1, '#2f7f2a');
    g.fillStyle = d;
    g.beginPath();
    g.arc(0, 0, s / 2, 0, TAU);
    g.fill();
    for (let i = 0; i < 9; i++) {
      g.save();
      g.rotate((i / 9) * TAU);
      g.fillStyle = 'rgba(255,255,240,.9)';
      g.beginPath();
      g.ellipse(0, -s * 0.25, s * 0.035, s * 0.085, 0, 0, TAU);
      g.fill();
      g.restore();
    }
  });
  const face = mat('lkSliceM', () => new THREE.MeshPhysicalMaterial({ map: slice, roughness: 0.2, clearcoat: 1 }));
  for (const [y, p, r] of [[0.34, 0.98, 0.3], [-0.3, 1.04, -0.5]]) {
    const g = group(head, parts);
    faceOut(g, y, p, 0.045);
    g.rotateZ(r);
    mesh(once('lkSliceG', () => new THREE.CylinderGeometry(0.135, 0.135, 0.035, 36).rotateX(H)), gloss('#4a9c3a', 0.3), g);
    mesh(once('lkSliceF', () => new THREE.CircleGeometry(0.133, 36)), face, g, [0, 0, 0.019]);
  }
  const steam = drift(cat.anchors.headTop, parts, { map: bubbleDot(), colors: ['#ffffff', '#d9ffe0', '#ffffff'], n: 10, inner: 0.3, radius: 0.75, height: 0.7, size: 0.1, speed: 0.2, swirl: 0.3, sway: 0.05, spin: 0.2 });
  parts[parts.length - 1].position.y = -0.35;
  return steam;
};

const boxingGloves: AccessoryBuilder = (cat, parts) => {
  const red = gloss('#e0202e', 0.18);
  const white = gloss('#fff6ea', 0.4);
  frontLegs(cat, parts, (g, side) => {
    mesh(once('lkCuff', () => lathe(smoothProf([[0.135, -0.56], [0.155, -0.52], [0.16, -0.42], [0.172, -0.38], [0.15, -0.375]], 20), 34)), red, g);
    mesh(once('lkBand', () => lathe([[0.166, -0.53], [0.174, -0.52], [0.174, -0.45], [0.166, -0.44]], 34)), white, g);
    mesh(ball(), red, g, [0, -0.67, 0.07], [0.15, 0, 0], [0.198, 0.158, 0.225]);
    mesh(ball(), red, g, [-0.13 * side, -0.62, 0.12], [0.3, 0, 0.5 * side], [0.072, 0.115, 0.08]);
    mesh(once('lkSeam', () => tube([V(-0.17, -0.7, 0.15), V(0, -0.735, 0.27), V(0.17, -0.7, 0.15)], 0.008, 24, 6)), gloss('#8a0c18', 0.4), g);
    for (let i = 0; i < 3; i++) mesh(once('lkLace', () => tube([V(-0.05, 0, 0), V(0, 0.014, 0.016), V(0.05, 0, 0)], 0.009, 12, 6)), white, g, [0, -0.41 - i * 0.045, 0.165]);
  });
  // knocked out: little stars go round and round
  const ring = group(cat.anchors.headTop, parts, [0, 0.16, 0], [0.16, 0, 0]);
  const star = once('lkStar', () => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const q = i % 2 ? 0.024 : 0.052;
      if (i) s.lineTo(Math.sin(a) * q, Math.cos(a) * q);
      else s.moveTo(0, q);
    }
    s.closePath();
    return cutout(s, 0.016, 0.012, 3, 2);
  });
  const stars = Array.from({ length: 5 }, (_, i) => mesh(star, lit(i % 2 ? '#fff3b0' : '#ffcf3a', 0.9), ring, [Math.sin((i / 5) * TAU) * 0.5, 0, Math.cos((i / 5) * TAU) * 0.5]));
  return (t) => {
    ring.rotation.y = t * 1.6;
    stars.forEach((s, i) => {
      s.rotation.y = -t * 1.6 + Math.sin(t * 3 + i) * 0.4;
      s.position.y = Math.sin(t * 3.2 + i * 1.7) * 0.05;
    });
  };
};

const jesterCap: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const cols = ['#7a3fe0', '#ffc22e', '#e8305f'];
  const horns = [-1, 0, 1].map((k) => {
    const m = gloss(cols[k + 1], 0.45);
    const p = k ? headYP(0.95 * k, 0.86, -0.04) : headYP(0, 1.3, -0.04);
    const g = group(head, parts, [p.x, p.y, p.z]);
    const pts = k ? [V(-0.16 * k, 0.0, 0), V(0.02 * k, 0.26, 0.0), V(0.3 * k, 0.32, 0.03), V(0.46 * k, 0.08, 0.05)] : [V(0, -0.05, -0.08), V(0, 0.22, -0.02), V(0, 0.4, 0.14), V(0, 0.28, 0.33)];
    mesh(once('lkHorn' + k, () => quill(pts, 0.25, (u) => 1.05 * (1 - u) ** 0.75 + 0.08, 36, 18)), m, g);
    const end = pts[3];
    const bell = group(g, parts, [end.x, end.y - 0.055, end.z]);
    mesh(ball(), gold(), bell, [0, 0, 0], [0, 0, 0], [0.072, 0.072, 0.072]);
    mesh(once('lkBellR', () => new THREE.TorusGeometry(0.07, 0.009, 7, 24).rotateX(H)), gloss('#a86a12', 0.35), bell);
    mesh(once('lkBellS', () => new THREE.BoxGeometry(0.09, 0.012, 0.02)), matte('#4a2a08'), bell, [0, -0.045, 0.055]);
    return { g, k };
  });
  // a zigzag collar that holds it all together
  const N = 14;
  mesh(once('lkRim', () => slab(168, 5, (u, v, side) => {
    const a = u * TAU;
    const zig = Math.abs(((u * N) % 1) * 2 - 1);
    const low = 0.78 - 0.16 * (1 - Math.cos(a)) * 0.5 - 0.16 * zig;
    return headYP(a, low + (1.02 - low) * v, side ? 0.05 : 0.01);
  })), gloss('#ffc22e', 0.45), head);
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.0) / N) * TAU;
    const p = headYP(a, 0.78 - 0.16 * (1 - Math.cos(a)) * 0.5 - 0.18, 0.05);
    mesh(ball(), i % 2 ? gloss('#e8305f', 0.3) : gloss('#7a3fe0', 0.3), head, [p.x, p.y, p.z], [0, 0, 0], [0.028, 0.028, 0.028]);
  }
  return (t) => {
    for (const { g, k } of horns) {
      g.rotation.z = Math.sin(t * 2.3 + k) * 0.06;
      g.rotation.x = Math.cos(t * 1.9 + k * 2) * 0.05;
    }
  };
};

const paperWings: AccessoryBuilder = (cat, parts) => {
  const sheet = (key: string, a: string, b: string) => mat(key, () => new THREE.MeshStandardMaterial({
    map: make(key + 'T', 256, (g, s) => {
      const d = g.createLinearGradient(0, 0, s, s);
      d.addColorStop(0, a);
      d.addColorStop(1, b);
      g.fillStyle = d;
      g.fillRect(0, 0, s, s);
      // waves, the way old paper has them
      g.strokeStyle = 'rgba(255,255,255,.55)';
      g.lineWidth = 3;
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < 9; x++)
          for (const r of [16, 10, 4]) {
            g.beginPath();
            g.arc((x + (y % 2) * 0.5) * 32, y * 32, r, Math.PI, TAU);
            g.stroke();
          }
    }), roughness: 0.75, side: THREE.DoubleSide, flatShading: true,
  }));
  const front = sheet('lkPaperA', '#ff7fa8', '#ffc4a0');
  const back = sheet('lkPaperB', '#7f8cf5', '#b8a4ff');
  const fold = (pts: [number, number, number][], tris: [number, number, number][]) => {
    const pos: number[] = [];
    const uv: number[] = [];
    for (const t of tris)
      for (const i of t) {
        pos.push(...pts[i]);
        uv.push(pts[i][0] * 0.8, pts[i][1] * 0.8 + 0.4);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };
  // sharp creases, like a crane
  const upper = once('lkWingU', () => fold([[0, 0, 0], [0.3, 0.5, 0.08], [0.62, 0.62, -0.02], [1.2, 0.98, 0.04], [0.92, 0.42, 0.09], [1.12, 0.2, -0.02], [0.62, 0.1, 0.08], [0.1, -0.14, 0]], [[0, 1, 6], [1, 2, 6], [2, 4, 6], [2, 3, 4], [4, 5, 6], [0, 6, 7]]));
  const lower = once('lkWingL', () => fold([[0, 0, 0], [0.5, 0.02, 0.07], [0.86, -0.06, -0.02], [0.6, -0.3, 0.05], [0.66, -0.52, -0.02], [0.24, -0.34, 0.06]], [[0, 1, 5], [1, 3, 5], [1, 2, 3], [3, 4, 5]]));
  const wings = [1, -1].map((s) => {
    const hinge = group(cat.anchors.back, parts, [0.12 * s, 0.14, -0.04]);
    const w = group(hinge, parts);
    w.scale.set(s * 1.05, 1.05, 1.05);
    mesh(upper, front, w);
    mesh(lower, back, w, [0, -0.02, -0.015]);
    return { hinge, s };
  });
  mesh(once('lkString', () => tube(Array.from({ length: 40 }, (_, i) => (i / 40) * TAU).map((a) => onBody(a, 0.8, 0.012)), 0.011, 110, 6, true)), matte('#e8405f'), group(cat.anchors.body, parts));
  return (t) => {
    const beat = Math.sin(t * 2.4);
    for (const { hinge, s } of wings) {
      hinge.rotation.y = s * (0.3 + beat * 0.2);
      hinge.rotation.z = s * beat * 0.06;
    }
  };
};

const lavaLamp: AccessoryBuilder = (cat, parts) => {
  const g = group(cat.anchors.headTop, parts, [0, -0.08, 0.02], [-0.06, 0, 0.03]);
  const metal = mat('lkChrome', () => new THREE.MeshStandardMaterial({ color: '#dfe3f2', metalness: 0.92, roughness: 0.16, envMapIntensity: 1.6 }));
  mesh(once('lkLampF', () => lathe(smoothProf([[0.22, -0.02], [0.2, 0.05], [0.13, 0.13], [0.15, 0.2]], 20), 44)), metal, g);
  mesh(once('lkLampC', () => lathe(smoothProf([[0.088, 0.68], [0.085, 0.72], [0.05, 0.78], [0.001, 0.8]], 14), 36)), metal, g);
  const time = { value: 0 };
  // blobs that rise and melt together, worked out on the glass itself
  const goo = new THREE.ShaderMaterial({
    uniforms: { uT: time },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform float uT;
      void main(){
        float a = atan(vP.x, vP.z); float y = (vP.y - 0.18) / 0.5;
        float f = 0.0;
        for (int i = 0; i < 6; i++) {
          float k = float(i);
          float up = 0.5 + 0.5 * sin(uT * (0.32 + k * 0.05) + k * 2.1);
          vec2 d = vec2(sin((a - k * 1.05 - sin(uT * 0.2 + k) * 0.5) * 0.5) * 1.5, (y - up) * 3.4);
          f += (0.05 + 0.02 * sin(k * 3.0)) / (dot(d, d) + 0.02);
        }
        f += 0.16 / (y * 6.0 + 0.35) + 0.1 / ((1.02 - y) * 9.0 + 0.4);
        float in1 = smoothstep(0.62, 0.7, f);
        float edge = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
        vec3 water = mix(vec3(0.42, 0.10, 0.62), vec3(0.10, 0.32, 0.86), y);
        vec3 wax = mix(vec3(1.0, 0.86, 0.22), vec3(1.0, 0.24, 0.46), clamp(y * 0.9 + 0.15 - (f - 0.7) * 0.2, 0.0, 1.0));
        vec3 c = mix(water * 1.15, wax * 1.35, in1) + edge * vec3(0.75, 0.7, 1.0) * 0.6;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  mesh(once('lkLampG', () => lathe(smoothProf([[0.15, 0.18], [0.2, 0.3], [0.17, 0.48], [0.088, 0.69]], 30), 48)), goo, g);
  const halo = glowSprite('#ff7ab8', 1.0, 0.45);
  halo.position.y = 0.42;
  g.add(halo);
  return (t) => {
    time.value = t;
    halo.material.opacity = 0.38 + 0.12 * Math.sin(t * 1.3);
    g.rotation.z = 0.03 + Math.sin(t * 1.1) * 0.02;
  };
};

const hourglass: AccessoryBuilder = (cat, parts) => {
  const body = group(cat.anchors.body, parts);
  mesh(once('lkChain', () => tube(Array.from({ length: 44 }, (_, i) => -Math.PI + (i / 43) * TAU).map((a) => onBody(a, 0.985 - 0.3 * Math.max(0, Math.cos(a)) ** 1.7, 0.016)), 0.013, 140, 7)), gold(), body);
  const at = onBody(0, 0.52, 0.085);
  const hang = group(cat.anchors.body, parts, [at.x, at.y, at.z], [-0.14, 0, 0]);
  const g = group(hang, parts, [0, 0, 0], [0, 0, 0], 1.2);
  for (const y of [0.15, -0.15]) mesh(once('lkCapH', () => lathe([[0.001, -0.016], [0.1, -0.016], [0.112, 0], [0.1, 0.016], [0.001, 0.016]], 34)), gold(), g, [0, y, 0]);
  for (let i = 0; i < 3; i++) mesh(once('lkRodH', () => new THREE.CylinderGeometry(0.009, 0.009, 0.3, 10)), gold(), g, [Math.sin((i / 3) * TAU + 0.6) * 0.092, 0, Math.cos((i / 3) * TAU + 0.6) * 0.092]);
  mesh(once('lkGlassH', () => lathe(smoothProf([[0.072, -0.135], [0.082, -0.08], [0.045, -0.03], [0.014, 0], [0.045, 0.03], [0.082, 0.08], [0.072, 0.135]], 40), 34)), mat('lkGlassM', () => new THREE.MeshPhysicalMaterial({ color: '#e4f8ff', transparent: true, opacity: 0.3, roughness: 0.02, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })), g);
  const sand = lit('#ffd35c', 0.8);
  const top = mesh(once('lkSandT', () => new THREE.ConeGeometry(0.07, 0.1, 26).rotateX(Math.PI).translate(0, 0.055, 0)), sand, g);
  const low = mesh(once('lkSandL', () => new THREE.ConeGeometry(0.07, 0.09, 26).translate(0, 0.045, 0)), sand, g, [0, -0.134, 0]);
  const run = mesh(once('lkSandR', () => new THREE.CylinderGeometry(0.0045, 0.0045, 0.12, 6)), sand, g, [0, -0.06, 0]);
  const dust = embers(hang, parts, { color: '#ffd35c', hot: '#ffffff', n: 10, radius: 0.2, height: 0.4, size: 0.02, speed: 0.25, swirl: 0.6 });
  parts[parts.length - 1].position.y = -0.2;
  return (t) => {
    dust(t);
    // seven seconds of sand, then it turns itself over
    const k = t % 8;
    const u = Math.min(1, k / 7);
    const turn = k > 7 ? (1 - Math.cos((k - 7) * Math.PI)) / 2 : 0;
    g.rotation.z = turn * Math.PI + Math.sin(t * 1.5) * 0.04;
    const a = Math.max(0.04, (1 - u) ** 0.5);
    top.scale.set(a, a, a);
    const b = Math.max(0.04, u ** 0.5);
    low.scale.set(b, b, b);
    run.visible = k < 6.8;
  };
};

const cloudShoes: AccessoryBuilder = (cat, parts) => {
  const puff = mat('lkCloud', () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#c9b8ff'), emissive: '#b9a8ff', emissiveIntensity: 0.22 }));
  const r = dice(7);
  const blobs = Array.from({ length: 15 }, (_, i) => {
    const a = (i / 15) * TAU;
    const up = i % 3 === 0 ? 0.06 : 0;
    return [Math.sin(a) * 0.125, -0.73 + up + r() * 0.02, 0.045 + Math.cos(a) * 0.15, 0.072 + r() * 0.028] as const;
  });
  frontLegs(cat, parts, (g, side) => {
    for (const [x, y, z, q] of blobs) mesh(ball(), puff, g, [x, y, z], [0, 0, 0], [q, q * 0.9, q]);
    mesh(ball(), puff, g, [0, -0.7, 0.05], [0, 0, 0], [0.15, 0.09, 0.17]);
    // small rainbows for wings
    ['#ff6f9c', '#ffb54a', '#ffe66a', '#7fe08a', '#6fc4ff', '#b48cff'].forEach((c, i) => mesh(once('lkBow' + i, () => new THREE.TorusGeometry(0.145 - i * 0.017, 0.0095, 8, 26, Math.PI)), lit(c, 0.55), g, [0.155 * side, -0.66, -0.03], [0, H, 0]));
  });
  hindParts(cat, parts, null, puff);
  const drops = drift(cat.root, parts, { map: starDot(), colors: ['#ffffff', '#ffe66a', '#ffb8e4'], n: 14, inner: 0.25, radius: 0.75, height: 0.5, size: 0.075, speed: 0.22, swirl: 0.4, sway: 0.05, spin: 0.7 });
  parts[parts.length - 1].position.set(0, 0.02, 0.3);
  return drops;
};

const littleOctopus: AccessoryBuilder = (cat, parts) => {
  const head = onHead(cat, parts);
  const skin = gloss('#ff7a6b', 0.28);
  const under = gloss('#ffd0bf', 0.45);
  const at = headYP(0.18, 1.32, 0.0);
  const body = group(head, parts, [at.x, at.y + 0.06, at.z], [-0.1, 0, -0.06]);
  mesh(once('lkOcto', () => lathe(smoothProf([[0.18, -0.06], [0.235, 0.05], [0.25, 0.2], [0.17, 0.36], [0.001, 0.41]], 34), 44)), skin, body);
  for (const [x, y, q] of [[-0.12, 0.31, 0.034], [0.06, 0.36, 0.028], [0.15, 0.27, 0.03], [-0.03, 0.29, 0.022]]) mesh(ball(), under, body, [x, y, Math.sqrt(Math.max(0, 0.243 ** 2 - x * x - Math.max(0, y - 0.18) ** 2 * 1.3))], [0, 0, 0], [q, q, 0.012]);
  const lids: THREE.Mesh[] = [];
  for (const s of [1, -1]) {
    mesh(ball(), gloss('#ffffff', 0.1), body, [0.085 * s, 0.12, 0.215], [0, 0, 0], [0.058, 0.066, 0.036]);
    mesh(ball(), gloss('#241433', 0.05), body, [0.08 * s, 0.115, 0.242], [0, 0, 0], [0.036, 0.044, 0.02]);
    mesh(ball(), lit('#ffffff', 0.8), body, [0.092 * s, 0.137, 0.26], [0, 0, 0], [0.012, 0.012, 0.008]);
    mesh(ball(), under, body, [0.16 * s, 0.055, 0.175], [0, 0, 0], [0.032, 0.02, 0.016]);
    lids.push(mesh(ball(), skin, body, [0.085 * s, 0.12, 0.216], [0, 0, 0], [0.062, 0.07, 0.04]));
  }
  mesh(once('lkOctoM', () => new THREE.TorusGeometry(0.028, 0.008, 7, 16, Math.PI).rotateZ(Math.PI)), gloss('#8a2430', 0.4), body, [0, 0.062, 0.238]);
  // eight arms hold on to his head, and never keep still
  const arms = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU + 0.2;
    const front = Math.cos(a) > 0.45;
    const long = front ? 0.36 : 0.62;
    const g = group(head, parts);
    const pts = Array.from({ length: 9 }, (_, k) => {
      const u = k / 8;
      const yaw = a + Math.sin(u * 5 + i) * 0.13 * u;
      const pitch = 1.28 - long * u * 1.35;
      return headYP(yaw, pitch, 0.045 * (1 - u) + 0.025);
    });
    const last = pts[8].clone().sub(V(0, 0.38, 0.06)).normalize();
    pts.push(pts[8].clone().addScaledVector(last, 0.07).add(V(0, 0.015, 0)), pts[8].clone().addScaledVector(last, 0.085).add(V(0, 0.07, 0)));
    mesh(quill(pts, 0.062, (u) => 1.05 - 0.78 * u, 46, 10), skin, g);
    for (let k = 1; k < 8; k++) mesh(ball(), under, g, [pts[k].x * 1.045, pts[k].y - 0.028, pts[k].z * 1.045], [0, 0, 0], [0.014, 0.014, 0.014]);
    pack(g);
    return { g, i };
  });
  mesh(ball(), satin('#ffd23f'), body, [-0.1, 0.4, 0.02], [0, 0, 0.5], [0.05, 0.035, 0.03]);
  mesh(ball(), satin('#ffd23f'), body, [-0.02, 0.425, 0.02], [0, 0, -0.3], [0.05, 0.035, 0.03]);
  return (t) => {
    const breath = Math.sin(t * 2.2) * 0.03;
    body.scale.set(1 + breath, 1 - breath, 1 + breath);
    body.rotation.z = -0.06 + Math.sin(t * 1.1) * 0.06;
    for (const l of lids) l.visible = t % 3.7 < 0.13;
    for (const { g, i } of arms) g.rotation.set(Math.sin(t * 1.6 + i) * 0.012, Math.sin(t * 1.3 + i * 1.9) * 0.03, 0);
  };
};

export const LUCKY: Partial<Record<AccessoryId, AccessoryBuilder>> = { tailPinwheel, cucumberMask, boxingGloves, jesterCap, paperWings, lavaLamp, hourglass, cloudShoes, littleOctopus };
