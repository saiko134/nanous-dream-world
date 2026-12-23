/** Captain Cosmo: a padded space suit with a golden visor, a jet pack and planets that circle around him. */
import * as THREE from 'three';
import { addRim } from '../../three/builder';
import { H, V, centred, cuff, drift, floorLight, frontLegs, group, hindParts, lathe, mat, silver, uvs, type SkinBuilder } from '../dress';
import { bodyShell, glowSprite, lit, mesh, onHead, once, pack, pawCrest, slab, tube } from '../parts';
import { chestScreen, orbitFloor, starDot, suitPad, suitPanels } from './fabrics';

const shell = () =>
  mat('ccShell', () => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#f1f2fa', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
    addRim(m, 0.35, new THREE.Color('#9fc4ff'));
    return m;
  });
const orange = () => mat('ccOrange', () => new THREE.MeshPhysicalMaterial({ color: '#ff6a10', roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12, side: THREE.DoubleSide }));
const navy = () => mat('ccNavy', () => new THREE.MeshPhysicalMaterial({ color: '#1b2657', roughness: 0.32, clearcoat: 0.8, metalness: 0.2, side: THREE.DoubleSide }));
const rubber = () => mat('ccRubber', () => new THREE.MeshStandardMaterial({ color: '#4a5070', roughness: 0.6, metalness: 0.2 }));
const visorGold = () => mat('ccVisor', () => new THREE.MeshPhysicalMaterial({ color: '#ffb52e', metalness: 1, roughness: 0.08, clearcoat: 1, envMapIntensity: 1.7, emissive: '#8a4a00', emissiveIntensity: 0.22, side: THREE.DoubleSide }));
const pad = () => mat('ccPad', () => new THREE.MeshStandardMaterial({ map: suitPad(), roughness: 0.66, side: THREE.DoubleSide }));
const cyan = () => mat('ccCyan', () => lit('#57e4ff', 1.3));

/** clear glass: hardly there in the middle, bright along the edge */
const glass = () =>
  mat(
    'ccGlass',
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uA: { value: new THREE.Color('#8fd6ff') }, uB: { value: new THREE.Color('#ffffff') } },
        vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uA, uB; varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){
            float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
            float sky = smoothstep(0.35, 0.95, vN.y) * 0.22;
            // two soft streaks of light over the glass
            float d = vN.x * 0.8 + vN.y * 0.6;
            float s = smoothstep(0.03, 0.0, abs(d + 0.1)) * 0.0 + smoothstep(0.045, 0.0, abs(length(vN.xy - vec2(-0.12, -0.02)) - 0.66)) * smoothstep(0.1, 0.5, vN.y - vN.x * 0.6) * 0.5;
            float a = 0.05 + pow(f, 2.6) * 0.75 + sky + s;
            gl_FragColor = vec4(mix(uA, uB, clamp(pow(f, 3.0) + s * 1.6, 0.0, 1.0)), a);
            #include <colorspace_fragment>
          }`,
      }),
  );
const flameMat = () =>
  mat(
    'ccFlame',
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uT: { value: 0 } },
        vertexShader: `uniform float uT; varying float vK; varying vec3 vN; varying vec3 vV;
          void main(){ vK = -position.y; vec3 p = position;
            float w = sin(uT * 26.0 + p.y * 14.0) * 0.12 + sin(uT * 41.0 + p.y * 23.0) * 0.07;
            p.xz *= 1.0 + w * vK; p.y *= 1.0 + 0.14 * sin(uT * 19.0);
            vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = normalize(-mv.xyz); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying float vK; varying vec3 vN; varying vec3 vV;
          void main(){ float f = abs(dot(normalize(vN), normalize(vV)));
            vec3 c = mix(vec3(1.0, 0.95, 0.75), vec3(1.0, 0.42, 0.06), smoothstep(0.0, 0.55, vK)); c = mix(vec3(0.45, 0.8, 1.0), c, smoothstep(0.0, 0.16, vK));
            gl_FragColor = vec4(c, pow(f, 1.3) * (1.0 - smoothstep(0.35, 1.0, vK)) * 0.95);
            #include <colorspace_fragment>
          }`,
      }),
  );

/* The helmet is a smooth egg around the whole head, open in front. */
const EGG = V(0, 0.45, 0.0);
const R = V(0.83, 0.73, 0.79);
/** a = around the face, b = away from straight ahead */
const egg = (a: number, b: number, k = 1) => V(EGG.x + Math.cos(a) * Math.sin(b) * R.x * k, EGG.y + Math.sin(a) * Math.sin(b) * R.y * k, EGG.z + Math.cos(b) * R.z * k);
/** the opening: a rounded window, a little wider than high */
const open = (a: number) => 1.03 + 0.1 * Math.abs(Math.cos(a)) ** 2 - 0.06 * Math.max(0, Math.sin(a));

/** a bellows: rings of rubber around a joint */
const bellows = (key: string, r: number, h: number, n: number, bulge: number) =>
  once(key, () => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= n * 6; i++) pts.push([r + bulge * Math.abs(Math.sin((i / 6) * Math.PI)) ** 0.7, (i / (n * 6)) * h]);
    return lathe(pts, 24);
  });

export const captainCosmo: SkinBuilder = (cat, parts) => {
  /* ---- helmet ---- */
  const head = onHead(cat, parts);
  mesh(once('ccHelmet', () => slab(84, 24, (u, v, side) => {
    const a = u * Math.PI * 2 - H;
    const e = open(a);
    const p = egg(a, e + (Math.PI - e) * v, side ? 1 : 0.955);
    p.y = Math.max(p.y, -0.15);
    return p;
  })), shell(), head);
  const rim = (k: number, db: number, r: number) => tube(Array.from({ length: 72 }, (_, i) => (i / 72) * Math.PI * 2).map((a) => egg(a, open(a) + db, k)), r, 160, 10, true);
  mesh(once('ccRim', () => rim(1.0, 0.0, 0.045)), orange(), head);
  mesh(once('ccRimIn', () => rim(0.97, -0.055, 0.026)), navy(), head);
  mesh(once('ccRimL', () => rim(1.03, 0.075, 0.0115)), cyan(), head);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const p = egg(a, open(a), 1.05);
    mesh(once('ccBolt', () => new THREE.SphereGeometry(0.0165, 8, 6)), silver(), head, [p.x, p.y, p.z]);
  }
  // stripes over the crown, and panel lines
  const over = (x: number, w: number, k: number, from: number, to: number) =>
    slab(6, 40, (u, v, side) => {
      const b = from + (to - from) * v;
      const q = x + (u - 0.5) * w;
      const p = V(q, 0, 0);
      const c = Math.sqrt(Math.max(0, 1 - (q / R.x) ** 2));
      p.y = EGG.y + Math.sin(b) * R.y * c * (side ? k : k - 0.012);
      p.z = EGG.z + Math.cos(b) * R.z * c * (side ? k : k - 0.012);
      return p;
    });
  mesh(once('ccStripe', () => over(0, 0.17, 1.012, 1.05, 3.3)), orange(), head);
  for (const s of [1, -1]) mesh(once('ccStripe' + s, () => over(0.125 * s, 0.028, 1.01, 1.06, 3.3)), navy(), head);
  // the golden sun visor, pushed up over the brow
  mesh(once('ccVisor', () => slab(48, 12, (u, v, side) => {
    const a = Math.PI * (0.5 + (0.5 - u) * 0.86);
    const e = open(a);
    return egg(a, e - 0.02 + 0.4 * v * (1 - 0.25 * Math.abs(u - 0.5) * 2), 1.075 + 0.03 * Math.sin(v * Math.PI) + (side ? 0 : -0.02));
  })), visorGold(), head);
  mesh(once('ccVisorE', () => tube(Array.from({ length: 33 }, (_, i) => Math.PI * (0.5 + (0.5 - i / 32) * 0.86)).map((a) => egg(a, open(a) - 0.02, 1.078)), 0.019, 80, 8)), navy(), head);
  mesh(once('ccVisorE2', () => tube(Array.from({ length: 33 }, (_, i) => i / 32).map((u) => egg(Math.PI * (0.5 + (0.5 - u) * 0.86), open(Math.PI * (0.5 + (0.5 - u) * 0.86)) - 0.02 + 0.4 * (1 - 0.25 * Math.abs(u - 0.5) * 2), 1.07)), 0.013, 80, 8)), navy(), head);
  // round ear pieces: hinge of the visor, speaker and light
  const beacons: THREE.Mesh[] = [];
  for (const s of [1, -1] as const) {
    const g = new THREE.Group();
    g.position.set(0.83 * s, 0.44, 0.1);
    g.rotation.y = H * s;
    head.add(g);
    mesh(once('ccPod', () => lathe([[0.17, -0.05], [0.175, 0.03], [0.15, 0.06], [0.13, 0.062], [0.128, 0.045], [0.001, 0.045]].map(([r, y]) => [r, y] as [number, number]), 36).rotateX(H)), orange(), g);
    mesh(once('ccPodB', () => new THREE.CylinderGeometry(0.19, 0.2, 0.05, 36).rotateX(H)), navy(), g, [0, 0, -0.03]);
    mesh(once('ccPodL', () => new THREE.TorusGeometry(0.1, 0.012, 7, 32)), cyan(), g, [0, 0, 0.055]);
    const crest = new THREE.Group();
    crest.position.set(0, 0, 0.045);
    pawCrest(crest, shell(), 0.125, 0.012);
    g.add(pack(crest));
    pack(g);
    // aerial with a blinking light
    const a = new THREE.Group();
    a.position.set(0.86 * s, 0.6, 0.02);
    a.rotation.z = -0.28 * s;
    head.add(a);
    mesh(once('ccAer', () => lathe([[0.024, 0], [0.024, 0.06], [0.011, 0.07], [0.009, 0.42]], 10)), silver(), a);
    for (const y of [0.13, 0.19, 0.25]) mesh(once('ccAerR', () => new THREE.TorusGeometry(0.02, 0.006, 5, 14).rotateX(H)), orange(), a, [0, y, 0]);
    pack(a);
    const b = mesh(once('ccBeacon', () => new THREE.SphereGeometry(0.034, 14, 10)), lit(s > 0 ? '#ff4b3a' : '#4dff9a', 1.4), a, [0, 0.44, 0]);
    beacons.push(b);
  }
  // the ears get a helmet of their own
  for (const e of [cat.anchors.earL, cat.anchors.earR]) {
    const g = group(e, parts);
    mesh(once('ccEar', () => lathe([[0.245, -0.03], [0.235, 0.05], [0.13, 0.27], [0.055, 0.405], [0.001, 0.44]], 28).scale(1, 1, 0.62)), shell(), g);
    mesh(once('ccEarT', () => lathe([[0.112, 0.31], [0.062, 0.41], [0.03, 0.45], [0.001, 0.46]], 24).scale(1, 1, 0.64)), orange(), g);
    mesh(once('ccEarR', () => new THREE.TorusGeometry(0.236, 0.02, 8, 36).rotateX(H).scale(1, 1, 0.62)), navy(), g, [0, 0.035, 0]);
    // a window in front
    const w = new THREE.Shape();
    w.moveTo(-0.1, 0.075);
    w.quadraticCurveTo(0, 0.05, 0.1, 0.075);
    w.quadraticCurveTo(0.06, 0.2, 0, 0.29);
    w.quadraticCurveTo(-0.06, 0.2, -0.1, 0.075);
    mesh(once('ccEarW', () => new THREE.ExtrudeGeometry(w, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 })), mat('ccPink', () => lit('#ff8f5a', 0.55)), g, [0, 0, 0.108], [-0.3, 0, 0]);
    pack(g);
  }
  pack(head);
  const pane = mesh(once('ccPane', () => {
    const N = 48;
    const M = 16;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const p = egg(a, open(a) * (j / M), 1.0 + 0.055 * (1 - (j / M) ** 2));
        pos.push(p.x, p.y, p.z);
        if (i < N && j < M) {
          const k = j * (N + 1) + i;
          idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }), glass(), head);
  pane.castShadow = false;
  pane.renderOrder = 4;

  /* ---- suit ---- */
  const suit = mat('ccSuit', () => new THREE.MeshPhysicalMaterial({ map: centred('ccSuit', suitPanels), roughness: 0.55, clearcoat: 0.25, side: THREE.DoubleSide }));
  parts.push(mesh(once('ccBody', () => lathe([[0.53, 0.0], [0.69, 0.08], [0.735, 0.2], [0.735, 0.32], [0.69, 0.5], [0.6, 0.72], [0.48, 0.9], [0.4, 0.98]], 56)), suit, cat.anchors.body));
  parts.push(bodyShell(cat, pad(), 0.02, 0.99));
  const body = group(cat.anchors.body, parts);
  mesh(once('ccBelt', () => lathe([[0.735, 0.27], [0.775, 0.285], [0.775, 0.385], [0.725, 0.4]], 60)), navy(), body);
  for (const y of [0.28, 0.392]) mesh(once('ccBeltE', () => new THREE.TorusGeometry(0.768, 0.0135, 6, 60).rotateX(H)), orange(), body, [0, y, 0]);
  // pouches and tools on the belt
  for (const a of [0.95, 1.45, -0.95, -1.45, 2.1, -2.1]) {
    const p = mesh(once('ccPouch', () => slab(6, 5, (u, v, side) => {
      const x = (u - 0.5) * 0.2;
      return V(x, -0.085 + 0.17 * v, side ? 0.06 * (1 - (Math.abs(u - 0.5) * 2) ** 4 * 0.6) : 0);
    })), Math.abs(a) > 1.2 && Math.abs(a) < 2 ? orange() : shell(), body, [Math.sin(a) * 0.77, 0.335, Math.cos(a) * 0.77]);
    p.rotation.y = a;
    const l = mesh(once('ccPouchL', () => new THREE.SphereGeometry(0.018, 10, 8)), cyan(), body, [Math.sin(a) * 0.835, 0.365, Math.cos(a) * 0.835]);
    l.rotation.y = a;
  }
  pack(body);
  // metal neck ring with latches
  const ringG = group(cat.anchors.neck, parts, [0, 0.0, 0.0], [0.06, 0, 0]);
  mesh(once('ccNeck', () => lathe([[0.5, -0.13], [0.62, -0.13], [0.65, -0.08], [0.63, -0.02], [0.57, 0.02], [0.5, 0.03]], 60)), silver(), ringG);
  mesh(once('ccNeckO', () => lathe([[0.655, -0.115], [0.672, -0.09], [0.66, -0.055], [0.64, -0.05]], 60)), orange(), ringG);
  mesh(once('ccNeckL', () => new THREE.TorusGeometry(0.606, 0.012, 6, 64).rotateX(H)), cyan(), ringG, [0, 0.0, 0]);
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * Math.PI * 2;
    mesh(once('ccLatch', () => new THREE.CapsuleGeometry(0.02, 0.05, 4, 10).scale(1.5, 1, 0.8)), navy(), ringG, [Math.sin(a) * 0.655, -0.075, Math.cos(a) * 0.655], [0, a, 0]);
  }
  pack(ringG);
  // control box on the chest
  const box = group(cat.anchors.body, parts, [0, 0.72, 0.755], [-0.24, 0, 0]);
  const round = (w: number, h: number, d: number, r: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 5 });
  };
  mesh(once('ccBox', () => round(0.4, 0.21, 0.08, 0.05)), shell(), box);
  mesh(once('ccBoxT', () => round(0.43, 0.05, 0.06, 0.02)), orange(), box, [0, 0.105, 0.004]);
  mesh(once('ccBoxS', () => round(0.17, 0.115, 0.004, 0.02)), navy(), box, [-0.085, -0.015, 0.095]);
  for (const [i, c] of ['#ff4b3a', '#ffd23f', '#4dff9a'].entries()) mesh(once('ccBtn', () => new THREE.CylinderGeometry(0.019, 0.021, 0.022, 16).rotateX(H)), mat('ccBtn' + i, () => lit(c, 0.9)), box, [0.05 + i * 0.053, 0.025, 0.105]);
  mesh(once('ccKnob', () => lathe([[0.036, 0], [0.036, 0.022], [0.028, 0.03], [0.001, 0.03]], 18).rotateX(H)), silver(), box, [0.066, -0.047, 0.095]);
  mesh(once('ccLever', () => new THREE.CapsuleGeometry(0.0085, 0.05, 4, 8)), orange(), box, [0.142, -0.045, 0.115], [0.4, 0, 0.3]);
  pack(box);
  const screen = mat('ccScreen', () => new THREE.MeshBasicMaterial({ map: chestScreen() }));
  mesh(once('ccScreenG', () => new THREE.PlaneGeometry(0.152, 0.1)), screen, box, [-0.085, -0.015, 0.1155]).castShadow = false;
  // ribbed hoses to the back
  const hoses = group(cat.anchors.body, parts);
  for (const s of [1, -1]) {
    const c = new THREE.CatmullRomCurve3([V(0.2 * s, 0.7, 0.8), V(0.36 * s, 0.6, 0.83), V(0.6 * s, 0.6, 0.58), V(0.72 * s, 0.68, 0.12), V(0.62 * s, 0.72, -0.4), V(0.34 * s, 0.7, -0.66)]);
    mesh(once('ccHose' + s, () => {
      const seg = 110;
      const g = new THREE.TubeGeometry(c, seg, 0.036, 10, false);
      const p = g.getAttribute('position');
      const mid = V(0, 0, 0);
      const q = V(0, 0, 0);
      for (let i = 0; i <= seg; i++) {
        c.getPointAt(i / seg, mid);
        const k = i % 2 ? 1 : 0.74;
        for (let j = 0; j <= 10; j++) {
          q.fromBufferAttribute(p, i * 11 + j).sub(mid).multiplyScalar(k).add(mid);
          p.setXYZ(i * 11 + j, q.x, q.y, q.z);
        }
      }
      g.computeVertexNormals();
      return g;
    }), s > 0 ? orange() : rubber(), hoses);
  }
  // rounded shoulders with a patch
  for (const s of [1, -1]) {
    const g = group(cat.anchors.body, parts, [0.52 * s, 0.76, 0.1], [0.1, 0, -0.8 * s]);
    mesh(bellows('ccSh', 0.15, 0.1, 3, 0.035), rubber(), g, [0, -0.07, 0]);
    mesh(once('ccShC', () => new THREE.SphereGeometry(0.2, 26, 12, 0, Math.PI * 2, 0, H).scale(1, 0.72, 1.1)), shell(), g, [0, 0.02, 0]);
    mesh(once('ccShE', () => new THREE.TorusGeometry(0.2, 0.021, 8, 40).rotateX(H).scale(1, 1, 1.1)), orange(), g, [0, 0.02, 0]);
    mesh(once('ccShS', () => new THREE.CylinderGeometry(0.07, 0.075, 0.02, 28)), navy(), g, [0, 0.162, 0]);
    const cr = new THREE.Group();
    cr.position.set(0, 0.172, 0);
    cr.rotation.set(-H, 0, H * s);
    pawCrest(cr, orange(), 0.1, 0.004);
    g.add(pack(cr));
    pack(g);
  }

  /* ---- legs ---- */
  frontLegs(cat, parts, (g, side) => {
    mesh(once('ccSleeve', () => uvs(cuff('ccSleeve0', [[0.11, 0.03], [0.16, -0.06], [0.168, -0.2], [0.155, -0.3]]).clone(), 4, 1.5)), pad(), g);
    mesh(bellows('ccElbow', 0.13, 0.11, 3, 0.034), rubber(), g, [0, -0.4, 0]);
    mesh(once('ccBand', () => lathe([[0.15, -0.335], [0.172, -0.325], [0.172, -0.285], [0.15, -0.275]], 28)), orange(), g);
    mesh(once('ccLow', () => lathe([[0.15, -0.61], [0.172, -0.6], [0.165, -0.45], [0.15, -0.41]], 28)), shell(), g);
    mesh(once('ccLowR', () => lathe([[0.15, -0.655], [0.182, -0.65], [0.186, -0.62], [0.165, -0.605]], 28)), orange(), g);
    // boots with a thick sole
    mesh(once('ccBoot', () => new THREE.SphereGeometry(0.15, 26, 14, 0, Math.PI * 2, 0, H * 1.02)), shell(), g, [0, -0.735, 0.05], [0, 0, 0], [1.03, 0.82, 1.27]);
    mesh(once('ccSole', () => lathe([[0.001, -0.02], [0.155, -0.02], [0.165, 0.0], [0.162, 0.04], [0.15, 0.045]], 30)), rubber(), g, [0, -0.762, 0.05], [0, 0, 0], [1.03, 1, 1.25]);
    for (const x of [-0.055, 0.055]) mesh(once('ccToeL', () => new THREE.CapsuleGeometry(0.008, 0.06, 3, 8)), navy(), g, [x, -0.66, 0.2], [1.0, 0, 0]);
    mesh(once('ccToeB', () => new THREE.TorusGeometry(0.13, 0.013, 6, 24, Math.PI).rotateX(-H)), orange(), g, [0, -0.7, 0.075], [0.35, 0, 0], [1.05, 1, 1.05]);
    // a wrist computer on one side, a flag of paws on the other
    mesh(once('ccWrist', () => new THREE.BoxGeometry(0.13, 0.095, 0.035)), navy(), g, [0, -0.52, 0.168]);
    if (side > 0) for (const [i, w] of [0.09, 0.06, 0.075].entries()) mesh(once('ccWr' + i, () => new THREE.BoxGeometry(w, 0.012, 0.01)), cyan(), g, [-0.045 + w / 2, -0.495 - i * 0.025, 0.188]);
    else {
      const cr = new THREE.Group();
      cr.position.set(0, -0.52, 0.186);
      pawCrest(cr, orange(), 0.062, 0.004);
      g.add(pack(cr));
    }
  });
  hindParts(cat, parts, pad(), null);
  for (const p of [cat.pawBL, cat.pawBR]) {
    parts.push(mesh(once('ccHB', () => new THREE.SphereGeometry(1.14, 24, 14)), shell(), p, [0, 0.1, 0.02], [0, 0, 0], [1, 1, 1]));
    parts.push(mesh(once('ccHS', () => lathe([[0.001, -0.35], [1.16, -0.35], [1.22, -0.1], [1.18, 0.2], [1.1, 0.24]], 26)), rubber(), p, [0, -0.3, 0.02]));
  }
  for (const h of [cat.haunchL, cat.haunchR]) parts.push(mesh(once('ccKnee', () => new THREE.TorusGeometry(1.09, 0.05, 6, 36).rotateY(H)), orange(), h, [0.12, 0.02, 0], [0, 0, 0], [1, 0.98, 0.97]));

  /* ---- jet pack ---- */
  const jet = group(cat.anchors.back, parts, [0, -0.02, -0.34]);
  mesh(once('ccPack', () => round(0.5, 0.56, 0.18, 0.1).translate(0, 0, -0.1)), shell(), jet);
  mesh(once('ccPackP', () => round(0.24, 0.3, 0.02, 0.05)), navy(), jet, [0, 0.04, -0.17]);
  mesh(once('ccPackL', () => new THREE.TorusGeometry(0.075, 0.014, 7, 30)), cyan(), jet, [0, 0.07, -0.18]);
  const flames: THREE.Mesh[] = [];
  for (const s of [1, -1]) {
    const x = 0.37 * s;
    mesh(once('ccTank', () => lathe([[0.001, -0.36], [0.1, -0.35], [0.15, -0.27], [0.155, 0.2], [0.13, 0.32], [0.07, 0.41], [0.001, 0.44]], 30)), shell(), jet, [x, 0.04, -0.06]);
    mesh(once('ccTankT', () => lathe([[0.137, 0.3], [0.077, 0.405], [0.03, 0.44], [0.001, 0.45]], 30)), orange(), jet, [x, 0.045, -0.06]);
    for (const y of [-0.2, 0.16]) mesh(once('ccTankB', () => lathe([[0.157, -0.025], [0.165, -0.02], [0.165, 0.02], [0.157, 0.025]], 30)), navy(), jet, [x, 0.04 + y, -0.06]);
    mesh(once('ccNozzle', () => lathe([[0.125, -0.14], [0.135, -0.13], [0.085, -0.03], [0.09, 0.02], [0.06, 0.03]], 26)), rubber(), jet, [x, -0.32, -0.06]);
    mesh(once('ccNozzleR', () => new THREE.TorusGeometry(0.127, 0.012, 6, 28).rotateX(H)), silver(), jet, [x, -0.455, -0.06]);
    // swept wings with a light on the tip
    const w = new THREE.Shape();
    w.moveTo(0, 0.16);
    w.lineTo(0.5 * s, -0.02);
    w.quadraticCurveTo(0.56 * s, -0.06, 0.53 * s, -0.13);
    w.lineTo(0.48 * s, -0.17);
    w.lineTo(0, -0.1);
    mesh(once('ccWing' + s, () => new THREE.ExtrudeGeometry(w, { depth: 0.022, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6 })), orange(), jet, [0.46 * s, 0.02, -0.08]);
    const w2 = new THREE.Shape();
    w2.moveTo(0.3 * s, 0.03);
    w2.lineTo(0.4 * s, -0.006);
    w2.lineTo(0.4 * s, -0.135);
    w2.lineTo(0.3 * s, -0.118);
    mesh(once('ccWing2' + s, () => new THREE.ExtrudeGeometry(w2, { depth: 0.036, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.012, bevelSegments: 1 })), shell(), jet, [0.46 * s, 0.02, -0.087]);
    mesh(once('ccNav', () => new THREE.SphereGeometry(0.03, 12, 9)), mat('ccNav' + s, () => lit(s > 0 ? '#ff4b3a' : '#4dff9a', 1.5)), jet, [1.0 * s, -0.07, -0.07]);
    const f = new THREE.Mesh(once('ccFlameG', () => lathe([[0.004, -1], [0.45, -0.62], [0.82, -0.3], [1, -0.08], [0.8, 0]], 20)), flameMat());
    f.position.set(x, -0.45, -0.06);
    f.scale.set(0.115, 0.34, 0.115);
    f.userData.loose = true;
    jet.add(f);
    flames.push(f);
    const gl = glowSprite('#ff8a2a', 0.5, 0.55);
    gl.position.set(x, -0.52, -0.06);
    jet.add(gl);
  }
  pack(jet);

  /* ---- his own little solar system ---- */
  const orbit = group(cat.root, parts, [0, 1.0, 0], [0.26, 0, -0.16]);
  const path = new THREE.Mesh(once('ccPath', () => new THREE.TorusGeometry(1.24, 0.0055, 5, 120).rotateX(H)), mat('ccPathM', () => new THREE.MeshBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.6, depthWrite: false })));
  orbit.add(path);
  const saturn = new THREE.Group();
  orbit.add(saturn);
  mesh(once('ccSat', () => {
    const g = new THREE.SphereGeometry(0.115, 28, 20);
    const p = g.getAttribute('position');
    const c: number[] = [];
    const a = new THREE.Color('#ffb057');
    const b = new THREE.Color('#fff0c4');
    const m = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      m.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(p.getY(i) * 95));
      c.push(m.r, m.g, m.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  }), mat('ccSatM', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ff9a3c', emissiveIntensity: 0.18 })), saturn);
  mesh(once('ccSatR', () => lathe([[0.15, 0], [0.19, 0.006], [0.235, 0], [0.19, -0.006], [0.15, 0]], 48)), mat('ccSatRM', () => new THREE.MeshStandardMaterial({ color: '#ffe2a6', roughness: 0.4, emissive: '#ffb85c', emissiveIntensity: 0.3, side: THREE.DoubleSide })), saturn, [0, 0, 0], [0.4, 0, 0.3]);
  const moon = new THREE.Group();
  orbit.add(moon);
  mesh(once('ccMoon', () => new THREE.SphereGeometry(0.068, 20, 14)), mat('ccMoonM', () => new THREE.MeshStandardMaterial({ color: '#9fd2ff', roughness: 0.55, emissive: '#3f8fff', emissiveIntensity: 0.35 })), moon);
  mesh(once('ccMoonS', () => new THREE.SphereGeometry(0.02, 10, 8).scale(1, 1, 0.4)), mat('ccMoonD', () => new THREE.MeshStandardMaterial({ color: '#5f9fe0', roughness: 0.7 })), moon, [0.02, 0.02, 0.06]);
  const mini = new THREE.Group();
  orbit.add(mini);
  mesh(once('ccMini', () => new THREE.SphereGeometry(0.045, 16, 12)), mat('ccMiniM', () => lit('#ff7fb8', 0.5)), mini);

  const ground = floorLight(cat, parts, orbitFloor(), '#ffffff', 3.0);
  const sky = drift(cat.root, parts, { map: starDot(), colors: ['#ffffff', '#ffe0a0', '#9fd8ff'], n: 40, inner: 0.7, radius: 1.5, height: 2.6, size: 0.085, speed: 0.045, swirl: 0.12, sway: 0.03, spin: 0.7, add: true });
  const fire = flameMat();

  return (t) => {
    fire.uniforms.uT.value = t;
    flames.forEach((f, i) => (f.scale.y = 0.32 + Math.sin(t * 13 + i * 2) * 0.035));
    const put = (g: THREE.Object3D, a: number) => g.position.set(Math.cos(a) * 1.24, 0, Math.sin(a) * 1.24);
    put(saturn, t * 0.42 - 0.95);
    put(moon, t * 0.42 + 2.1);
    put(mini, t * 0.42 + 3.4);
    saturn.rotation.y = t * 0.6;
    ground.rotation.z = t * 0.05;
    beacons.forEach((b, i) => ((b.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.sin(t * 3.2 + i * 3.1) > 0.2 ? 1.9 : 0.35));
    sky(t);
  };
};
