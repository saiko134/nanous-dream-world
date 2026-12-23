/**
 * The Final Boss: the outfit for who has all six plushies. Obsidian armour with
 * light burning in the cracks, a horned crown, shoulders that look back at you,
 * a cape with flames, a health bar over his head and six glass orbs with what
 * is left of the other bosses.
 */
import * as THREE from 'three';
import { addRim } from '../../three/builder';
import { H, V, chain, clawGeo, crystalGeo, cuff, cutout, dice, drift, floorLight, frontLegs, furGeo, furMat, group, hindParts, lathe, mat, onBody, silver, uvs, type SkinBuilder } from '../dress';
import { bodyShell, drape, embers, faceOut, glowSprite, gold, headPlate, headYP, lit, mesh, onHead, once, pack, pawCrest, quill, slab, tube } from '../parts';
import { bossBar, bossCape, bossCracks, bossFloor, bossRing, bossSkin, sparkDot } from './fabrics';

const TAU = Math.PI * 2;
const HOT = '#ff2f8f';

const black = () =>
  mat('fbBlack', () => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#34256a', metalness: 0.28, roughness: 0.27, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
    addRim(m, 0.5, new THREE.Color('#ff7fd0'));
    return m;
  });
const deep = () => mat('fbDeep', () => new THREE.MeshPhysicalMaterial({ color: '#150d30', metalness: 0.3, roughness: 0.4, clearcoat: 0.7, side: THREE.DoubleSide }));
/** the light in the cracks: all of it breathes together */
const hot = () => mat('fbHot', () => lit(HOT, 1.5));
const core = () => mat('fbCore', () => lit('#ff8fc4', 1.6));
const ruby = () => mat('fbRuby', () => new THREE.MeshPhysicalMaterial({ color: '#ff2f7f', roughness: 0.04, clearcoat: 1, emissive: '#d0105a', emissiveIntensity: 0.7, flatShading: true }));
const bone = () => mat('fbBone', () => new THREE.MeshPhysicalMaterial({ color: '#fff1dc', roughness: 0.42, clearcoat: 0.4 }));
const hornM = () =>
  mat('fbHorn', () => {
    const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.15 });
    addRim(m, 0.45, new THREE.Color('#ff9fd8'));
    return m;
  });
const skin = () =>
  mat('fbSkin', () => {
    const map = bossSkin();
    const glow = bossCracks();
    return new THREE.MeshPhysicalMaterial({ map, emissiveMap: glow, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.1, roughness: 0.42, clearcoat: 0.5, side: THREE.DoubleSide });
  });
const cloth = () => mat('fbCape', () => new THREE.MeshPhysicalMaterial({ map: bossCape(), vertexColors: true, roughness: 0.72, sheen: 1, sheenColor: new THREE.Color('#ff6fb8'), sheenRoughness: 0.5, side: THREE.DoubleSide }));
const lining = () => mat('fbLining', () => new THREE.MeshPhysicalMaterial({ color: '#b3124f', roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#ffa0d0'), side: THREE.DoubleSide }));

const ball = () => once('fbBall', () => new THREE.SphereGeometry(1, 18, 13));
const small = () => once('fbSmall', () => new THREE.SphereGeometry(1, 10, 8));

/** a sharp spike with a golden foot; stands on the origin and points up */
function spike(parent: THREE.Object3D, p: THREE.Vector3, dir: THREE.Vector3, r: number, len: number, m: THREE.Material = gold(), foot = true) {
  const g = new THREE.Group();
  g.position.copy(p);
  g.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
  g.updateMatrix();
  const put = (geo: THREE.BufferGeometry, mt: THREE.Material, y: number, s: [number, number, number]) => {
    const o = mesh(geo, mt, parent);
    o.position.set(0, y, 0).applyMatrix4(g.matrix);
    o.quaternion.copy(g.quaternion);
    o.scale.set(...s);
  };
  put(
    once('fbSpike', () => lathe([[1, 0], [0.86, 0.14], [0.52, 0.5], [0.2, 0.84], [0.001, 1]], 14)),
    m,
    0,
    [r, len, r],
  );
  if (foot) put(once('fbFoot', () => lathe([[1.0, -0.4], [1.35, -0.2], [1.38, 0.2], [1.05, 0.5]], 18)), gold(), 0, [r, r * 0.6, r]);
}

/** a ridged horn: gets thinner, and darker towards the point */
function hornGeo(pts: THREE.Vector3[], r: number, ridges: number) {
  const seg = 90;
  const sides = 13;
  const g = quill(pts, r, (u) => (1 - u) ** 0.72 * (1 + 0.075 * Math.abs(Math.sin(u * ridges * Math.PI)) ** 0.6) + 0.02, seg, sides);
  const p = g.getAttribute('position');
  const col = new Float32Array(p.count * 3);
  const a = new THREE.Color('#2a1d52');
  const b = new THREE.Color('#f7d9b0');
  const c = new THREE.Color();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    c.copy(a).lerp(b, Math.max(0, (u - 0.42) / 0.58) ** 1.3).multiplyScalar(0.62 + 0.38 * Math.abs(Math.sin(u * ridges * Math.PI)) ** 0.5);
    for (let j = 0; j <= sides; j++) col.set([c.r, c.g, c.b], (i * (sides + 1) + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** lightning over the armour: from the heart outwards */
const bolt = (a: number, y: number, da: number, dy: number, n: number, seed: number) => {
  const r = dice(seed);
  return Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1);
    return onBody(a + da * u + (i % 2 ? 1 : -1) * 0.07 * r(), y + dy * u + (r() - 0.5) * 0.05, 0.098);
  });
};

/* ---- what is left of the other bosses, each in its own glass ball ---- */

const teal = () => mat('fbTeal', () => new THREE.MeshPhysicalMaterial({ color: '#4fe0d8', roughness: 0.3, clearcoat: 1, emissive: '#1a8f8a', emissiveIntensity: 0.4 }));
const green = () => mat('fbGreen', () => new THREE.MeshPhysicalMaterial({ color: '#4fae3f', roughness: 0.35, clearcoat: 1, emissive: '#1f6a1a', emissiveIntensity: 0.4 }));
const lime = () => mat('fbLime', () => new THREE.MeshStandardMaterial({ color: '#dcffb0', roughness: 0.5, emissive: '#8fd05a', emissiveIntensity: 0.35 }));
const yellow = () => mat('fbYellow', () => new THREE.MeshPhysicalMaterial({ color: '#ffd45c', roughness: 0.35, clearcoat: 1, emissive: '#d08a10', emissiveIntensity: 0.4 }));
const wool = () => mat('fbWool', () => new THREE.MeshStandardMaterial({ color: '#b77cff', roughness: 0.85, emissive: '#6a2fc0', emissiveIntensity: 0.35 }));
const blue = () => mat('fbBlue', () => new THREE.MeshPhysicalMaterial({ color: '#4f7dff', roughness: 0.35, clearcoat: 1, emissive: '#1a3fb0', emissiveIntensity: 0.4 }));
const orange = () => mat('fbOrange', () => new THREE.MeshPhysicalMaterial({ color: '#ff8a2c', roughness: 0.4, clearcoat: 0.8, emissive: '#b04a08', emissiveIntensity: 0.35 }));

const RELICS: { glow: string; make: (g: THREE.Group) => void }[] = [
  {
    // the fan of the Vacuumizer
    glow: '#4fe8e0',
    make: (g) => {
      mesh(once('fbFanR', () => new THREE.TorusGeometry(0.085, 0.013, 8, 30)), gold(), g);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        mesh(once('fbFan', () => new THREE.SphereGeometry(1, 12, 9).scale(0.021, 0.036, 0.008)), teal(), g, [Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0], [0.5, 0.5, a - H]);
      }
      mesh(ball(), ruby(), g, [0, 0, 0.006], [0, 0, 0], [0.024, 0.024, 0.02]);
    },
  },
  {
    // a slice of the Commander
    glow: '#9bff6a',
    make: (g) => {
      mesh(once('fbCuA', () => lathe([[0.001, -0.02], [0.086, -0.02], [0.093, -0.012], [0.093, 0.012], [0.086, 0.02], [0.001, 0.02]], 32).rotateX(H)), green(), g);
      mesh(once('fbCuB', () => new THREE.CylinderGeometry(0.079, 0.079, 0.0425, 32).rotateX(H)), lime(), g);
      for (const z of [0.022, -0.022])
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          mesh(small(), i % 2 ? yellow() : bone(), g, [Math.cos(a) * 0.046, Math.sin(a) * 0.046, z], [0, 0, a - H], [0.0055, 0.013, 0.003]);
        }
      mesh(small(), green(), g, [0, 0, 0.0215], [0, 0, 0], [0.017, 0.017, 0.003]);
    },
  },
  {
    // a piece of the moon, with his cap on
    glow: '#ffe07a',
    make: (g) => {
      mesh(
        once('fbMoon', () => {
          const s = new THREE.Shape();
          s.absarc(0, 0, 0.09, 0.75, TAU - 0.75, false);
          s.absarc(0.048, 0, 0.07, TAU - 1.05, 1.05, true);
          return cutout(s, 0.02, 0.012, 20, 3).translate(-0.004, 0, -0.01);
        }),
        yellow(),
        g,
      );
      mesh(once('fbMoonS', () => crystalGeo().clone().scale(0.017, 0.034, 0.017)), bone(), g, [0.045, 0.0, 0]);
      mesh(once('fbMoonS2', () => crystalGeo().clone().scale(0.017, 0.034, 0.017)), bone(), g, [0.045, 0.004, 0], [Math.PI, 0, 0]);
    },
  },
  {
    // the bone that Captain Woof is still looking for
    glow: '#ffb27a',
    make: (g) => {
      const q = new THREE.Group();
      q.rotation.z = 0.7;
      mesh(once('fbBoneA', () => new THREE.CapsuleGeometry(0.02, 0.095, 5, 14).rotateZ(H)), bone(), q);
      for (const x of [-1, 1]) for (const y of [-1, 1]) mesh(ball(), bone(), q, [x * 0.063, y * 0.021, 0], [0, 0, 0], [0.029, 0.027, 0.026]);
      mesh(once('fbBoneR', () => new THREE.TorusGeometry(0.022, 0.0065, 7, 20).rotateY(H)), ruby(), q);
      g.add(pack(q));
    },
  },
  {
    // the Knit Kraken, wound up again
    glow: '#c79bff',
    make: (g) => {
      mesh(ball(), wool(), g, [0, 0, 0], [0, 0, 0], [0.072, 0.072, 0.072]);
      for (let i = 0; i < 9; i++) mesh(once('fbYarn', () => new THREE.TorusGeometry(0.0725, 0.0068, 6, 30)), i % 3 ? wool() : ruby(), g, [0, 0, 0], [i * 0.71, i * 1.23, 0]);
      mesh(once('fbYarnE', () => tube([V(0.04, -0.06, 0.03), V(0.075, -0.085, 0.02), V(0.05, -0.1, 0), V(0.0, -0.092, 0.02)], 0.006, 24, 6)), wool(), g);
    },
  },
  {
    // Admiral Quack, on a very small bath day
    glow: '#7fb6ff',
    make: (g) => {
      mesh(ball(), yellow(), g, [-0.006, -0.032, 0], [0, 0, 0], [0.064, 0.044, 0.048]);
      mesh(once('fbDuckT', () => new THREE.ConeGeometry(0.022, 0.05, 12)), yellow(), g, [-0.066, -0.008, 0], [0, 0, 0.75]);
      mesh(ball(), yellow(), g, [0.03, 0.026, 0], [0, 0, 0], [0.038, 0.036, 0.036]);
      mesh(ball(), orange(), g, [0.069, 0.019, 0], [0, 0, 0], [0.022, 0.0095, 0.019]);
      for (const z of [1, -1]) {
        mesh(small(), deep(), g, [0.05, 0.036, 0.024 * z], [0, 0, 0], [0.0065, 0.0075, 0.005]);
        mesh(ball(), yellow(), g, [-0.012, -0.026, 0.044 * z], [0, 0, 0.3], [0.03, 0.02, 0.011]);
      }
      mesh(once('fbDuckH', () => new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, H).scale(0.052, 0.03, 0.026)), blue(), g, [0.026, 0.05, 0], [0, 0.35, 0]);
      mesh(ball(), gold(), g, [0.034, 0.062, 0.022], [0, 0, 0], [0.008, 0.008, 0.005]);
    },
  },
];

const orbGlass = (i: number, c: string) =>
  mat(
    'fbOrb' + i,
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uC: { value: new THREE.Color(c) } },
        vertexShader: `varying vec3 vN; varying vec3 vV;
          void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uC; varying vec3 vN; varying vec3 vV;
          void main(){
            float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
            float spot = smoothstep(0.86, 0.95, dot(normalize(vN), normalize(vec3(-0.45, 0.62, 0.64))));
            float low = smoothstep(0.8, 1.0, dot(normalize(vN), normalize(vec3(0.5, -0.6, 0.6)))) * 0.35;
            gl_FragColor = vec4(mix(uC, vec3(1.0), clamp(pow(f, 4.0) * 0.8 + spot + low, 0.0, 1.0)), 0.1 + pow(f, 2.2) * 0.85 + spot * 0.8 + low);
            #include <colorspace_fragment>
          }`,
      }),
  );

/** the shoulder: a cat of armour that watches along */
function shoulder(g: THREE.Group, s: 1 | -1) {
  // the lames below
  for (let i = 0; i < 3; i++) {
    const r = 0.235 - i * 0.022;
    mesh(once('fbLame' + i, () => lathe([[r - 0.03, 0.07], [r, 0.04], [r + 0.018, -0.03], [r + 0.012, -0.052], [r - 0.004, -0.05]], 40)), black(), g, [0, -0.055 - i * 0.068, 0]);
    mesh(once('fbLameE' + i, () => new THREE.TorusGeometry(r + 0.013, 0.0095, 7, 44).rotateX(H)), gold(), g, [0, -0.104 - i * 0.068, 0]);
  }
  // the head
  mesh(once('fbShA', () => new THREE.SphereGeometry(0.262, 36, 18, 0, TAU, 0, H * 1.02).scale(1.02, 0.94, 1.02)), black(), g, [0, -0.02, 0]);
  mesh(once('fbShB', () => new THREE.TorusGeometry(0.266, 0.019, 9, 52).rotateX(H)), gold(), g, [0, -0.02, 0]);
  const face = new THREE.Group();
  face.rotation.set(0, 0.5 * s, 0);
  g.add(face);
  const at = (a: number, p: number, k = 1) => V(Math.sin(a) * Math.cos(p) * 0.268 * k, -0.02 + Math.sin(p) * 0.25 * k, Math.cos(a) * Math.cos(p) * 0.268 * k);
  for (const e of [1, -1]) {
    // eyes that burn, under a golden brow
    mesh(once('fbShEye' + e, () => quill([at(0.17 * e, 0.42, 1.01), at(0.32 * e, 0.5, 1.02), at(0.52 * e, 0.66, 1.0)], 0.03, (u) => Math.sin(Math.PI * (0.08 + u * 0.9)) ** 0.8, 22, 8)), hot(), face);
    mesh(once('fbShBrow' + e, () => quill([at(0.08 * e, 0.5, 1.03), at(0.3 * e, 0.63, 1.05), at(0.62 * e, 0.84, 1.03)], 0.02, (u) => 0.5 + 0.5 * Math.sin(Math.PI * u), 22, 8)), gold(), face);
    // ears
    const p = at(0.52 * e, 0.98, 0.94);
    mesh(once('fbShEar', () => lathe([[0.075, 0], [0.066, 0.05], [0.034, 0.13], [0.001, 0.19]], 20).scale(1, 1, 0.62)), black(), face, [p.x, p.y, p.z], [0.12, 0.5 * e, -0.42 * e]);
    mesh(once('fbShEarT', () => lathe([[0.04, 0.117], [0.0395, 0.126], [0.022, 0.166], [0.001, 0.202]], 18).scale(1, 1, 0.66)), gold(), face, [p.x, p.y, p.z], [0.12, 0.5 * e, -0.42 * e]);
    // fangs over the edge
    const f = at(0.24 * e, 0.0, 1.05);
    const c = mesh(clawGeo(), bone(), face, [f.x, f.y + 0.045, f.z - 0.004], [0.28, 0.24 * e, 0], [0.1, 0.125, 0.06]);
    c.castShadow = false;
    for (const q of [0.5, 0.74]) {
      const o = at(q * e, 0.0, 1.05);
      mesh(clawGeo(), bone(), face, [o.x, o.y + 0.03, o.z], [0.2, q * e, 0], [0.06, 0.07, 0.05]);
    }
    // whiskers of gold wire
    for (const k of [0, 1]) mesh(once('fbShW' + e + k, () => quill([at(0.2 * e, 0.24 - k * 0.1, 1.03), at(0.5 * e, 0.27 - k * 0.12, 1.09), at(0.84 * e, 0.34 - k * 0.16, 1.17)], 0.0085, (u) => 1 - u * 0.8, 20, 6)), gold(), face);
  }
  const n = at(0, 0.3, 1.02);
  mesh(ball(), gold(), face, [n.x, n.y, n.z], [0, 0, 0], [0.028, 0.019, 0.018]);
  mesh(once('fbShStripe', () => slab(5, 26, (u, v, side) => at((u - 0.5) * 0.17 * (1 - v * 0.35), 0.52 + v * 1.5, 1.012 + (side ? 0.02 : 0)))), gold(), face);
  pack(face);
  // crystals out of the shoulder
  for (const [a, l, r, m] of [
    [0.35, 0.34, 0.052, 0],
    [0.95, 0.27, 0.045, 1],
    [-0.28, 0.25, 0.043, 1],
  ] as const) {
    const p = V(Math.sin(a) * 0.13 * s, 0.17 - Math.abs(a - 0.3) * 0.06, -0.09);
    spike(g, p, V(Math.sin(a) * 1.05 * s, 1, -0.32), r, l, m ? black() : hot());
  }
  pack(g);
}

export const finalBoss: SkinBuilder = (cat, parts) => {
  /* ---- the horned crown ---- */
  const head = onHead(cat, parts);
  // an angry brow that runs into the horns
  const lo = (y: number) => 0.5 + 0.42 * Math.min(1, Math.abs(y) / 0.62) ** 0.75 - 0.5 * Math.max(0, Math.abs(y) - 0.95) ** 1.2;
  const top = (y: number) => lo(y) + 0.17 + 0.1 * Math.max(0, 1 - Math.abs(y) / 0.34) ** 1.3;
  mesh(once('fbBrow', () => headPlate({ yaw: [-1.5, 1.5], lo, hi: top, off: (_y, _p, v) => 0.05 + 0.03 * Math.sin(v * Math.PI), thick: 0.03, nu: 96, nv: 10 })), black(), head);
  for (const [k, f, r] of [
    ['A', lo, 0.0145],
    ['B', top, 0.0125],
  ] as const)
    mesh(once('fbBrowE' + k, () => tube(Array.from({ length: 41 }, (_, i) => -1.5 + (i / 40) * 3).map((y) => headYP(y, f(y), 0.054)), r, 96, 6)), gold(), head);
  // cracks of light in the brow
  for (const s of [1, -1]) {
    mesh(once('fbBrowL' + s, () => quill([0.24, 0.42, 0.6, 0.8, 1.02, 1.22].map((y, i) => headYP(y * s, lo(y) + 0.085 + (i % 2 ? 0.022 : -0.016), 0.084)), 0.0125, (u) => Math.sin(Math.PI * (0.06 + 0.88 * u)), 60, 6)), hot(), head);
    for (const y of [0.33, 0.72, 1.12]) {
      const m = mesh(small(), gold(), head, [0, 0, 0], [0, 0, 0], [0.017, 0.017, 0.012]);
      faceOut(m, y * s, lo(y) + 0.035, 0.078);
    }
  }
  // the stone between the eyes
  const stone = new THREE.Group();
  faceOut(stone, 0, 0.66, 0.1);
  mesh(once('fbStoneB', () => { const g = new THREE.TorusGeometry(0.076, 0.017, 9, 6); return g.rotateZ(H).scale(0.82, 1.22, 1); }), gold(), stone);
  mesh(once('fbStone', () => new THREE.OctahedronGeometry(0.075, 1).scale(0.84, 1.24, 0.6)), ruby(), stone);
  for (const [x, y] of [[0, 0.125], [0, -0.118], [0.084, 0.0], [-0.084, 0.0]]) mesh(small(), gold(), stone, [x, y, 0], [0, 0, 0], [0.016, 0.016, 0.014]);
  head.add(pack(stone));
  // blades of the crown
  for (const [y, h, r] of [
    [0, 0.42, 0.05],
    [0.3, 0.33, 0.042],
    [-0.3, 0.33, 0.042],
    [0.56, 0.25, 0.035],
    [-0.56, 0.25, 0.035],
  ] as const) {
    const p = headYP(y, top(y) + 0.02, 0.045);
    spike(head, p, V(y * 0.42, 1, 0.1 - Math.abs(y) * 0.1), r, h, y ? black() : hot());
    if (y) spike(head, p.clone().add(V(0, 0.012, 0.026)), V(y * 0.42, 1, 0.06), r * 0.5, h * 0.72, hot(), false);
    mesh(small(), gold(), head, [p.x + y * 0.42 * h * 1.02, p.y + h * 1.0, p.z + 0.1 * h], [0, 0, 0], [0.0125, 0.0125, 0.0125]);
  }
  // the horns
  const horns = ([1, -1] as const).map((s) => {
    const line = [V(0.52 * s, 0.68, -0.03), V(0.76 * s, 0.78, -0.07), V(0.97 * s, 1.0, -0.08), V(1.0 * s, 1.27, -0.03), V(0.86 * s, 1.52, 0.04), V(0.67 * s, 1.68, 0.1)];
    mesh(once('fbHorn' + s, () => hornGeo(line, 0.142, 15)), hornM(), head);
    const c = new THREE.CatmullRomCurve3(line);
    for (const [u, r, w] of [
      [0.075, 0.147, 0.026],
      [0.13, 0.14, 0.013],
      [0.47, 0.098, 0.017],
      [0.52, 0.091, 0.0095],
    ] as const) {
      const p = c.getPointAt(u);
      const m = mesh(once('fbHR' + u, () => new THREE.TorusGeometry(r, w, 9, 34)), gold(), head, [p.x, p.y, p.z]);
      m.quaternion.setFromUnitVectors(V(0, 0, 1), c.getTangentAt(u));
    }
    for (let i = 0; i < 7; i++) {
      const p = c.getPointAt(0.075);
      const t = c.getTangentAt(0.075);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), t);
      const o = V(Math.cos((i / 7) * TAU) * 0.16, Math.sin((i / 7) * TAU) * 0.16, 0).applyQuaternion(q);
      mesh(small(), i % 2 ? ruby() : gold(), head, [p.x + o.x, p.y + o.y, p.z + o.z], [0, 0, 0], [0.018, 0.018, 0.018]);
    }
    // a crack of light all along the front
    mesh(
      once('fbHC' + s, () => {
        const pts = Array.from({ length: 15 }, (_, i) => {
          const u = 0.17 + (i / 14) * 0.62;
          const r = 0.142 * (1 - u) ** 0.72;
          return c.getPointAt(u).add(V((i % 2 ? 1 : -1) * 0.018 * (1 - u), 0, r * 0.97));
        });
        return quill(pts, 0.015, (u) => (1 - u) ** 0.6 * (0.7 + 0.3 * Math.sin(u * 30)), 90, 6);
      }),
      hot(),
      head,
    );
    const end = glowSprite(HOT, 0.42, 0.5);
    end.position.copy(line[5]);
    head.add(end);
    return end;
  });
  // cheek guards
  for (const s of [1, -1]) {
    mesh(
      once('fbCheek' + s, () =>
        headPlate({
          yaw: s > 0 ? [0.98, 1.95] : [-1.95, -0.98],
          lo: (y) => -0.5 + 0.55 * Math.max(0, (Math.abs(y) - 1.35) / 0.6) + 0.55 * Math.max(0, (1.2 - Math.abs(y)) / 0.22) ** 1.6,
          hi: (y) => 0.36 + 0.1 * Math.abs(y) - 0.42 * Math.max(0, (1.2 - Math.abs(y)) / 0.22) ** 1.6,
          off: (_y, _p, v) => 0.04 + 0.035 * Math.sin(v * Math.PI),
          thick: 0.028,
          nu: 22,
          nv: 12,
        }),
      ),
      black(),
      head,
    );
    for (const [y, p, l] of [
      [1.5, 0.22, 0.2],
      [1.52, -0.02, 0.17],
      [1.5, -0.24, 0.13],
    ])
      spike(head, headYP(y * s, p, 0.065), V(s * 1, 0.35 + p, -0.55), 0.03, l);
    mesh(once('fbCheekL' + s, () => tube([[1.62, -0.33], [1.4, -0.47], [1.2, -0.47], [1.07, -0.28], [1.01, -0.03], [1.07, 0.2], [1.2, 0.44], [1.4, 0.49]].map(([y, p]) => headYP(y * s, p, 0.052)), 0.0125, 70, 7)), gold(), head);
    for (const [y, p, r] of [[1.2, 0.02, 0.034], [1.22, -0.2, 0.024], [1.24, 0.22, 0.024]]) {
      const m = mesh(small(), ruby(), head, [0, 0, 0], [0, 0, 0], [r * 0.8, r, r * 0.5]);
      faceOut(m, y * s, p, 0.074);
    }
  }
  pack(head);
  // golden points and rings on the ears
  for (const [e, s] of [
    [cat.anchors.earL, 1],
    [cat.anchors.earR, -1],
  ] as const) {
    const g = group(e, parts);
    mesh(once('fbEarT', () => lathe([[0.118, 0.27], [0.11, 0.3], [0.06, 0.41], [0.02, 0.5], [0.001, 0.54]], 24).scale(1, 1, 0.64)), gold(), g);
    mesh(once('fbEarR', () => new THREE.TorusGeometry(0.119, 0.0135, 8, 34).rotateX(H).scale(1, 1, 0.64)), black(), g, [0, 0.272, 0]);
    for (const [y, r] of [[0.13, 0.186], [0.1, 0.199]]) mesh(once('fbEarQ' + y, () => new THREE.TorusGeometry(r, 0.0095, 7, 34).rotateX(H).scale(1, 1, 0.64)), gold(), g, [0, y, 0]);
    mesh(small(), ruby(), g, [0.02 * s, 0.33, 0.062], [0, 0, 0], [0.019, 0.026, 0.012]);
    pack(g);
  }

  /* ---- the armour ---- */
  parts.push(bodyShell(cat, skin(), 0.018, 0.99));
  const body = group(cat.anchors.body, parts);
  mesh(once('fbBody', () => uvs(lathe([[0.55, 0.02], [0.7, 0.09], [0.738, 0.22], [0.738, 0.34], [0.695, 0.52], [0.605, 0.74], [0.5, 0.9], [0.42, 0.985]], 64), 3, 1.5)), skin(), body);
  const plate = (key: string, a0: number, a1: number, y0: number, y1: number, bulge: number, tilt = 0) => {
    const at = (u: number, v: number, off: number) => {
      const a = a0 + (a1 - a0) * u;
      const y = y0 + (y1 - y0) * v + tilt * (u - 0.5);
      return onBody(a, y, off);
    };
    mesh(once('fbP' + key, () => slab(18, 12, (u, v, side) => at(u, v, side ? 0.092 + bulge * (Math.sin(u * Math.PI) * Math.sin(v * Math.PI)) ** 0.6 : 0.07))), black(), body);
    mesh(once('fbPE' + key, () => tube([...[0, 0.33, 0.67].map((u) => at(u, 0, 0.096)), ...[0, 0.33, 0.67].map((v) => at(1, v, 0.096)), ...[1, 0.67, 0.33].map((u) => at(u, 1, 0.096)), ...[1, 0.67, 0.33].map((v) => at(0, v, 0.096))], 0.0105, 56, 6, true)), gold(), body);
  };
  for (const s of [1, -1]) {
    plate('pec' + s, 0.12 * s, 0.98 * s, 0.6, 0.88, 0.05, -0.05);
    plate('side' + s, 1.1 * s, 1.95 * s, 0.5, 0.84, 0.035, 0.03);
    plate('rib' + s, 0.72 * s, 1.5 * s, 0.36, 0.52, 0.03, 0.05);
    plate('back' + s, 2.1 * s, 3.0 * s, 0.34, 0.86, 0.035);
    for (const [i, [da, dy]] of ([[1.15, -0.1], [0.95, 0.12], [0.8, -0.3]] as const).entries()) mesh(once('fbBolt' + s + i, () => quill(bolt(0.1 * s, 0.7, da * s, dy, 11, 5 + i * 3 + s), 0.0125, (u) => 1 - u * 0.75, 66, 6)), hot(), body);
  }
  // the belt, with plates that hang from it
  mesh(once('fbBelt', () => lathe([[0.735, 0.235], [0.785, 0.25], [0.79, 0.345], [0.735, 0.36]], 64)), deep(), body);
  for (const y of [0.243, 0.353]) mesh(once('fbBeltE', () => new THREE.TorusGeometry(0.782, 0.0145, 7, 72).rotateX(H)), gold(), body, [0, y, 0]);
  for (let i = 0; i < 18; i++) {
    const a = ((i + 0.5) / 18) * TAU;
    mesh(small(), i % 3 ? gold() : ruby(), body, [Math.sin(a) * 0.796, 0.298, Math.cos(a) * 0.796], [0, a, 0], i % 3 ? [0.018, 0.018, 0.012] : [0.03, 0.03, 0.018]);
  }
  for (const a of [0.86, 1.32, 1.78, 2.24, -0.86, -1.32, -1.78, -2.24]) {
    const g = new THREE.Group();
    g.position.set(Math.sin(a) * 0.79, 0.25, Math.cos(a) * 0.79);
    g.rotation.set(0, a, 0);
    mesh(
      once('fbTas', () => {
        const s = new THREE.Shape();
        s.moveTo(-0.13, 0.02);
        s.lineTo(0.13, 0.02);
        s.quadraticCurveTo(0.15, -0.1, 0, -0.215);
        s.quadraticCurveTo(-0.15, -0.1, -0.13, 0.02);
        return cutout(s, 0.018, 0.012, 6, 2);
      }),
      black(),
      g,
      [0, 0, 0],
      [-0.3, 0, 0],
    );
    mesh(once('fbTasE', () => tube([V(-0.138, 0.02, 0.028), V(-0.125, -0.08, 0.03), V(-0.05, -0.178, 0.03), V(0, -0.222, 0.03), V(0.05, -0.178, 0.03), V(0.125, -0.08, 0.03), V(0.138, 0.02, 0.028)], 0.0105, 28, 6)), gold(), g, [0, 0, 0], [-0.3, 0, 0]);
    const cr = new THREE.Group();
    cr.position.set(0, -0.07, 0.056);
    cr.rotation.x = -0.3;
    pawCrest(cr, gold(), 0.1, 0);
    g.add(pack(cr));
    body.add(pack(g));
  }
  pack(body);
  // the heart: a boss shows where you have to aim
  const heart = group(cat.anchors.body, parts, [0, 0.735, 0.735], [-0.32, 0, 0]);
  mesh(
    once('fbHeartS', () => {
      const s = new THREE.Shape();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + H;
        const r = i % 2 ? 0.112 : i % 4 ? 0.155 : 0.192;
        if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      s.closePath();
      return cutout(s, 0.02, 0.014, 4, 3);
    }),
    gold(),
    heart,
  );
  mesh(once('fbHeartR', () => lathe([[0.1, 0], [0.125, 0.02], [0.125, 0.05], [0.104, 0.066], [0.092, 0.05]], 44).rotateX(H)), black(), heart, [0, 0, 0.026]);
  mesh(once('fbHeartR2', () => new THREE.TorusGeometry(0.106, 0.0105, 8, 44)), gold(), heart, [0, 0, 0.09]);
  for (let i = 0; i < 8; i++) mesh(small(), ruby(), heart, [Math.cos((i / 8) * TAU + 0.39) * 0.117, Math.sin((i / 8) * TAU + 0.39) * 0.117, 0.082], [0, 0, 0], [0.0125, 0.0125, 0.01]);
  mesh(once('fbHeartC', () => new THREE.SphereGeometry(0.094, 30, 14, 0, TAU, 0, H).rotateX(H).scale(1, 1, 0.62)), hot(), heart, [0, 0, 0.055]);
  const mark = new THREE.Group();
  mark.position.set(0, 0.004, 0.108);
  pawCrest(mark, core(), 0.098, 0);
  heart.add(pack(mark));
  pack(heart);
  const beat = glowSprite(HOT, 0.9, 0.55);
  beat.position.set(0, 0, 0.16);
  heart.add(beat);

  // shoulders
  for (const s of [1, -1] as const) {
    const g = group(cat.anchors.body, parts, [0.69 * s, 0.83, 0.13], [0.16, 0, -0.5 * s], 1.24);
    shoulder(g, s);
  }

  /* ---- collar, fur and cape ---- */
  const neck = group(cat.anchors.neck, parts, [0, 0, 0]);
  const POINTS = 7;
  const wide = 1.62;
  const ridge = (u: number) => Math.abs(((u * POINTS) % 1) * 2 - 1);
  const rise = (u: number) => (0.46 + 0.16 * Math.cos((u - 0.5) * Math.PI)) * (0.8 + 0.2 * (1 - ridge(u)) ** 1.4);
  const fan = (u: number, v: number, off = 0) => {
    const a = (u - 0.5) * 2 * wide;
    const y = -0.1 + rise(u) * v;
    const r = 0.565 + 0.4 * v ** 1.35 + off;
    return V(Math.sin(a) * r, y, -Math.cos(a) * r * 0.95);
  };
  mesh(once('fbCollar', () => slab(84, 9, (u, v, side) => fan(u, v, side ? 0.016 : 0))), black(), neck);
  mesh(once('fbCollarI', () => slab(84, 9, (u, v, side) => fan(u, 0.04 + v * 0.9, side ? -0.004 : -0.012))), lining(), neck);
  mesh(once('fbCollarE', () => tube(Array.from({ length: 85 }, (_, i) => fan(i / 84, 1, 0.006)), 0.0165, 126, 6)), gold(), neck);
  for (const u of [0, 1]) mesh(once('fbCollarS' + u, () => tube(Array.from({ length: 9 }, (_, i) => fan(u, i / 8, 0.006)), 0.0165, 40, 8)), gold(), neck);
  for (let i = 0; i < POINTS; i++) {
    const u = (i + 0.5) / POINTS;
    mesh(once('fbRib' + i, () => quill(Array.from({ length: 8 }, (_, k) => fan(u, k / 7, 0.02)), 0.016, (w) => 1 - w * 0.4, 40, 7)), gold(), neck);
    const p = fan(u, 1);
    spike(neck, p, V(p.x * 0.6, 0.62, p.z * 0.6), 0.03, 0.15);
    mesh(small(), ruby(), neck, [fan(u, 0.62, -0.02).x, fan(u, 0.62).y, fan(u, 0.62, -0.02).z], [0, 0, 0], [0.026, 0.034, 0.026]);
  }
  mesh(once('fbNeck', () => lathe([[0.5, -0.15], [0.6, -0.15], [0.628, -0.1], [0.6, -0.04], [0.52, -0.02]], 60)), gold(), neck, [0, 0, 0], [0.08, 0, 0]);
  for (let i = 0; i < 26; i++) {
    const a = ((i + 0.5) / 26) * TAU;
    mesh(small(), i % 2 ? hot() : silver(), neck, [Math.sin(a) * 0.622, -0.098 - Math.cos(a) * 0.05, Math.cos(a) * 0.622], [0, 0, 0], [0.02, 0.02, 0.02]);
  }
  chain(neck, V(-0.44, -0.16, 0.5), V(0.44, -0.16, 0.5), 0.1, 16, 0.023);
  pack(neck);
  const fur = group(cat.anchors.neck, parts, [0, -0.17, -0.02]);
  mesh(once('fbFur', () => furGeo(Array.from({ length: 27 }, (_, i) => -1.52 + (i / 26) * 3.04).map((a) => V(Math.sin(a) * 0.68, -0.02 - 0.05 * Math.abs(Math.sin(a)), -Math.cos(a) * 0.64)), 0.085, { n: 1150, len: 0.135, seed: 11 })), furMat('fbFur', '#5a3f9c', '#ff9fdc'), fur);

  const back = group(cat.anchors.neck, parts, [0, 0, -0.03]);
  const d = drape({
    arc: 2.75,
    path: [
      [0.5, -0.1],
      [0.68, -0.26],
      [0.84, -0.52],
      [0.99, -0.75],
      [1.18, -0.88],
      [1.42, -0.905],
    ],
    folds: 8,
    amp: 0.065,
    dag: 11,
  });
  mesh(once('fbCapeG', () => d.geo), cloth(), back);
  mesh(once('fbCapeE', () => tube(d.hem, 0.015, 160, 5)), gold(), back);
  mesh(once('fbCapeL', () => tube(d.left, 0.016, 60, 6)), gold(), back);
  mesh(once('fbCapeR', () => tube(d.right, 0.016, 60, 6)), gold(), back);
  pack(back);

  /* ---- legs, paws, tail ---- */
  frontLegs(cat, parts, (g, side) => {
    mesh(once('fbSleeve', () => uvs(cuff('fbSleeve0', [[0.12, 0.03], [0.166, -0.07], [0.168, -0.24], [0.153, -0.42], [0.148, -0.62]]).clone(), 1.5, 1.4)), skin(), g);
    // the elbow
    for (let i = 0; i < 3; i++) {
      // bands that slide over each other, drawn down to a point in front
      const y0 = -0.15 - i * 0.072;
      const dip = (u: number) => 0.045 * Math.max(0, -Math.cos(u * TAU)) ** 3; // the seam is at the back
      const band = (u: number, v: number, side: number) => {
        const r = 0.172 + 0.012 * Math.sin(v * Math.PI) + (side ? 0.016 : 0) - i * 0.003;
        return V(-Math.sin(u * TAU) * r, y0 - 0.078 * v - dip(u) * v, -Math.cos(u * TAU) * r);
      };
      mesh(once('fbArm' + i, () => slab(36, 4, band)), black(), g);
      mesh(once('fbArmE' + i, () => tube(Array.from({ length: 48 }, (_, k) => band(k / 48, 1, 0.6)), 0.0092, 72, 5, true)), gold(), g);
    }
    mesh(once('fbArmG', () => crystalGeo().clone().scale(0.026, 0.07, 0.016).rotateX(Math.PI)), hot(), g, [0, -0.375, 0.188]);
    // gauntlets with a flared, pointed edge
    const edge = (u: number) => -0.415 + 0.075 * (1 - Math.abs(((u * 6) % 1) * 2 - 1)) ** 1.2;
    const wall = (u: number, v: number, side: number) => {
      const y = -0.655 + (edge(u) + 0.655) * v;
      const r = 0.163 + 0.05 * v ** 2.2 + (side ? 0.016 : 0);
      return V(-Math.sin(u * TAU) * r, y, -Math.cos(u * TAU) * r);
    };
    mesh(once('fbGaunt', () => slab(54, 7, wall)), black(), g);
    mesh(once('fbGauntE', () => tube(Array.from({ length: 72 }, (_, i) => wall(i / 72, 1, 0.5)), 0.0115, 108, 6, true)), gold(), g);
    for (const [y, r] of [[-0.645, 0.183], [-0.56, 0.186]]) mesh(once('fbGR' + y, () => new THREE.TorusGeometry(r, 0.0125, 8, 44).rotateX(H)), gold(), g, [0, y, 0]);
    mesh(once('fbGL', () => new THREE.TorusGeometry(0.1845, 0.0095, 7, 44).rotateX(H)), hot(), g, [0, -0.602, 0]);
    for (const a of [0.0, 0.9, -0.9]) spike(g, V(Math.sin(a) * 0.195, -0.5, Math.cos(a) * 0.195), V(Math.sin(a), 0.5, Math.cos(a)), 0.0235, 0.095);
    // the paw: plates and claws
    mesh(once('fbPaw', () => new THREE.SphereGeometry(0.152, 28, 14, 0, TAU, 0, H * 1.05)), black(), g, [0, -0.735, 0.05], [0, 0, 0], [1.04, 0.84, 1.28]);
    for (const [z, k] of [[0.1, 1], [0.035, 1.05]]) mesh(once('fbPawB' + z, () => new THREE.TorusGeometry(0.142 * k, 0.0125, 7, 30, Math.PI)), gold(), g, [0, -0.735, z + 0.03], [-0.5, 0, 0], [1.02, 0.86, 1]);
    for (const x of [-0.085, -0.029, 0.029, 0.085]) {
      mesh(clawGeo(), gold(), g, [x, -0.712, 0.225 - Math.abs(x) * 0.42], [-0.95, x * 3.4, 0], [0.095, 0.105, 0.095]);
      mesh(small(), black(), g, [x, -0.722, 0.206 - Math.abs(x) * 0.42], [0, 0, 0], [0.03, 0.032, 0.034]);
    }
    void side;
  });
  hindParts(cat, parts, skin(), black());
  for (const p of [cat.pawBL, cat.pawBR]) {
    const g = group(p, parts);
    for (const x of [-0.62, 0, 0.62]) mesh(clawGeo(), gold(), g, [x, 0.08, 1.02 - Math.abs(x) * 0.42], [-0.95, x * 0.6, 0], [0.78, 0.95, 0.5]);
    mesh(once('fbHR', () => new THREE.TorusGeometry(1.12, 0.08, 7, 34, Math.PI)), gold(), g, [0, 0.05, 0.25], [-0.35, 0, 0]);
    pack(g);
  }
  for (const [h, s] of [
    [cat.haunchL, 1],
    [cat.haunchR, -1],
  ] as const) {
    const g = group(h, parts);
    // a plate on the outside of the thigh
    const at = (u: number, v: number, k: number) => {
      const a = (0.12 + 1.35 * u) * s;
      const b = -0.55 + 1.35 * v - 0.25 * Math.abs(u - 0.5) * (1 - v);
      return V(Math.sin(a) * Math.cos(b) * k, Math.sin(b) * k * 0.98, Math.cos(a) * Math.cos(b) * k * 0.97);
    };
    mesh(once('fbThigh' + s, () => slab(18, 14, (u, v, side) => at(u, v, side ? 1.13 + 0.07 * (Math.sin(u * Math.PI) * Math.sin(v * Math.PI)) ** 0.7 : 1.1))), black(), g);
    mesh(once('fbThighE' + s, () => tube([...[0, 0.25, 0.5, 0.75].map((u) => at(u, 0, 1.135)), ...[0, 0.33, 0.67].map((v) => at(1, v, 1.135)), ...[1, 0.75, 0.5, 0.25].map((u) => at(u, 1, 1.135)), ...[1, 0.67, 0.33].map((v) => at(0, v, 1.135))], 0.034, 64, 6, true)), gold(), g);
    const q = at(0.5, 0.52, 1.18);
    spike(g, q, q.clone().add(V(0, 0.35, 0)), 0.09, 0.32);
    mesh(once('fbThighL' + s, () => quill([[0.12, 0.3], [0.3, 0.42], [0.42, 0.26], [0.6, 0.3], [0.74, 0.2], [0.9, 0.34]].map(([u, v]) => at(u, v, 1.2)), 0.038, (u) => Math.sin(Math.PI * (0.08 + 0.86 * u)), 44, 6)), hot(), g);
    pack(g);
  }
  // the end of the tail: a mace of crystals
  const tip = group(cat.anchors.tailTip, parts);
  mesh(once('fbTailR', () => lathe([[0.075, -0.1], [0.12, -0.085], [0.125, -0.03], [0.09, 0]], 28)), gold(), tip);
  mesh(ball(), black(), tip, [0, 0.07, 0], [0, 0, 0], [0.105, 0.105, 0.105]);
  const gr = dice(31);
  for (let i = 0; i < 11; i++) {
    const y = 1 - (i / 11) * 1.35;
    const a = i * 2.39996;
    const q = Math.sqrt(Math.max(0, 1 - y * y));
    const dir = V(Math.cos(a) * q, y, Math.sin(a) * q);
    spike(tip, V(0, 0.07, 0).addScaledVector(dir, 0.085), dir, 0.03 + gr() * 0.008, 0.12 + gr() * 0.06, i % 3 ? gold() : hot(), i % 3 !== 0);
  }
  pack(tip);
  const lamp = glowSprite(HOT, 0.6, 0.5);
  lamp.position.y = 0.08;
  tip.add(lamp);

  /* ---- his health bar ---- */
  const bar = group(cat.root, parts);
  mesh(
    once('fbBarF', () => {
      const s = new THREE.Shape();
      const [w, h] = [0.56, 0.1];
      s.moveTo(-w + 0.05, -h);
      s.lineTo(w - 0.05, -h);
      s.lineTo(w + 0.06, 0);
      s.lineTo(w - 0.05, h);
      s.lineTo(-w + 0.05, h);
      s.lineTo(-w - 0.06, 0);
      s.closePath();
      return cutout(s, 0.03, 0.018, 4, 3).translate(0, 0, -0.03);
    }),
    gold(),
    bar,
  );
  for (const s of [1, -1]) {
    spike(bar, V(0.61 * s, 0, 0), V(s, 0.0, 0), 0.036, 0.14, black());
    for (const k of [1, -1]) spike(bar, V(0.53 * s, 0.095 * k, 0), V(s * 0.7, k, 0), 0.024, 0.09);
  }
  const cr = new THREE.Group();
  cr.position.set(0, 0.125, 0.0);
  mesh(once('fbBarC', () => new THREE.CylinderGeometry(0.066, 0.058, 0.036, 20)), gold(), cr);
  for (const a of [-1, 0, 1]) {
    mesh(once('fbBarT', () => new THREE.ConeGeometry(0.022, 0.07, 10)), gold(), cr, [a * 0.043, 0.048, 0.02], [0, 0, -a * 0.25]);
    mesh(small(), ruby(), cr, [a * 0.052, 0.087, 0.02], [0, 0, 0], [0.013, 0.013, 0.013]);
  }
  bar.add(pack(cr));
  pack(bar);
  const sign = new THREE.Mesh(once('fbBarP', () => new THREE.PlaneGeometry(1.08, 0.1688)), mat('fbBarM', () => new THREE.MeshBasicMaterial({ map: bossBar(), transparent: true })));
  sign.position.z = 0.022;
  bar.add(sign);

  /* ---- the orbs ---- */
  const orbit = group(cat.root, parts, [0, 1.0, -0.06], [0.44, 0, 0]);
  const orbs = RELICS.map(({ glow, make }, i) => {
    const o = new THREE.Group();
    orbit.add(o);
    const inside = new THREE.Group();
    make(inside);
    o.add(pack(inside));
    const glass = new THREE.Mesh(once('fbOrbG', () => new THREE.SphereGeometry(0.135, 30, 20)), orbGlass(i, glow));
    glass.renderOrder = 4;
    o.add(glass);
    const cap = new THREE.Group();
    mesh(once('fbOrbC', () => lathe([[0.001, 0.036], [0.022, 0.03], [0.05, 0.008], [0.056, -0.012], [0.05, -0.012]], 24)), gold(), cap, [0, 0.13, 0]);
    mesh(once('fbOrbC2', () => lathe([[0.05, 0.012], [0.056, 0.012], [0.05, -0.008], [0.022, -0.03], [0.001, -0.036]], 24)), gold(), cap, [0, -0.13, 0]);
    mesh(once('fbOrbB', () => new THREE.TorusGeometry(0.138, 0.0055, 6, 40)), gold(), cap, [0, 0, 0], [0, H, 0]);
    o.add(pack(cap));
    const g = glowSprite(glow, 0.52, 0.42);
    o.add(g);
    return { o, inside, g };
  });
  const trail = new THREE.Mesh(once('fbTrail', () => new THREE.TorusGeometry(1.42, 0.0055, 5, 130, 4.9).rotateX(H).rotateY(-2.45 - H)), mat('fbTrailM', () => new THREE.MeshBasicMaterial({ color: '#ff9fd8', transparent: true, opacity: 0.45, depthWrite: false })));
  orbit.add(trail);

  /* ---- the floor trembles ---- */
  const circle = floorLight(cat, parts, bossFloor(), '#ff8fcf', 3.4);
  const wave = floorLight(cat, parts, bossRing(), '#ff5fae', 1);
  wave.position.y = 0.026;
  const sparks = drift(cat.root, parts, { map: sparkDot(), colors: ['#ffd98a', '#ff8fd0', '#ffffff'], n: 26, inner: 0.65, radius: 1.45, height: 2.7, size: 0.075, speed: 0.1, swirl: 0.35, sway: 0.05, spin: 1.2, add: true });
  const fire = embers(cat.root, parts, { color: '#ff2f8f', hot: '#ffe0a0', n: 40, radius: 1.25, height: 2.2, size: 0.05, speed: 0.2, swirl: 0.7 });

  return (t) => {
    // a heartbeat: two quick knocks, then a rest
    const k = t % 1.6;
    const knock = Math.exp(-(((k - 0.18) / 0.09) ** 2)) + 0.7 * Math.exp(-(((k - 0.46) / 0.1) ** 2));
    (hot() as THREE.MeshStandardMaterial).emissiveIntensity = 1.15 + knock * 0.9;
    (skin() as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.85 + knock * 0.75;
    beat.material.opacity = 0.42 + knock * 0.4;
    beat.scale.setScalar(0.82 + knock * 0.3);
    mark.scale.setScalar(1 + knock * 0.1);
    lamp.material.opacity = 0.4 + knock * 0.25;
    for (const h of horns) h.material.opacity = 0.34 + knock * 0.3;
    // the bar floats over his crown, also when he walks or sleeps
    const n = cat.head.position;
    bar.scale.setScalar(1.1);
    bar.position.set(n.x, n.y + 1.56 + Math.sin(t * 1.4) * 0.025, n.z + 0.02);
    bar.rotation.set(-0.06, Math.sin(t * 0.6) * 0.1, Math.sin(t * 0.9) * 0.012);
    orbs.forEach(({ o, inside, g }, i) => {
      // they sway around his back; in front of him the view stays free
      const a = (i - 2.5) * 0.82 + Math.sin(t * 0.42) * 0.3;
      o.position.set(Math.sin(a) * 1.42, Math.sin(t * 1.3 + i * 2) * 0.035, -Math.cos(a) * 1.42);
      o.rotation.x = -0.44;
      inside.rotation.y = t * 0.7 + i;
      g.material.opacity = 0.34 + Math.sin(t * 2 + i) * 0.1;
    });
    circle.rotation.z = -t * 0.07;
    (circle.material as THREE.MeshBasicMaterial).opacity = 0.75 + knock * 0.25;
    const w = (t % 3.2) / 3.2;
    wave.scale.setScalar(0.9 + w * 3.4);
    (wave.material as THREE.MeshBasicMaterial).opacity = (1 - w) ** 1.6 * 0.8 * Math.min(1, w * 9);
    sparks(t);
    fire(t);
  };
};
