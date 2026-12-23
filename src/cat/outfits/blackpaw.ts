/** Captain Blackpaw: a velvet admiral's coat, a hat with great plumes, his ship's wheel, and a parrot that keeps the treasure. */
import * as THREE from 'three';
import { addRim } from '../../three/builder';
import { H, V, bodyR, chain, clasp, cuff, cutout, dice, drift, floorLight, frontLegs, furGeo, furMat, group, hindParts, lathe, mat, onBody, uvs, type SkinBuilder } from '../dress';
import { bodyShell, drape, embers, gold, headYP, mesh, once, onHead, pack, quill, slab, tube } from '../parts';
import { captainHem, captainVelvet, coinDot, compassFloor, deckWood, sailorStripes } from './fabrics';

const phys = (key: string, o: THREE.MeshPhysicalMaterialParameters) => mat('bp' + key, () => new THREE.MeshPhysicalMaterial(o));
const velvet = () => phys('Velvet', { map: captainVelvet(), roughness: 0.62, sheen: 1, sheenColor: new THREE.Color('#ff7a8a'), sheenRoughness: 0.42, side: THREE.DoubleSide });
/** the same velvet for the cloak, with the shade of its folds */
const cloakVelvet = () => phys('Cloak', { map: captainVelvet(), roughness: 0.62, sheen: 1, sheenColor: new THREE.Color('#ff7a8a'), sheenRoughness: 0.42, side: THREE.DoubleSide, vertexColors: true });
const hem = () => mat('bpHem', () => new THREE.MeshStandardMaterial({ map: captainHem(), metalness: 0.45, roughness: 0.4, side: THREE.DoubleSide, envMapIntensity: 1.1 }));
const felt = () =>
  mat('bpFelt', () => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#1c1430', roughness: 0.8, sheen: 1, sheenColor: new THREE.Color('#8a78d8'), sheenRoughness: 0.4, side: THREE.DoubleSide });
    addRim(m, 0.5, new THREE.Color('#8fa8ff'));
    return m;
  });
const lining = () => phys('Lining', { color: '#a80d26', roughness: 0.46, sheen: 0.45, sheenColor: new THREE.Color('#ff6a7c'), sheenRoughness: 0.35, side: THREE.DoubleSide });
const lace = () => phys('Lace', { color: '#fffaf0', roughness: 0.75, sheen: 1, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide });
const shirt = () => mat('bpShirt', () => new THREE.MeshStandardMaterial({ map: sailorStripes(), roughness: 0.85 }));
const teal = () => phys('Teal', { color: '#0f8f8c', roughness: 0.34, sheen: 1, sheenColor: new THREE.Color('#9ffff0'), clearcoat: 0.35, side: THREE.DoubleSide });
const hide = () => phys('Hide', { color: '#4a2413', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, side: THREE.DoubleSide });
const wood = () => phys('Wood', { map: deckWood(), roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 });
const ruby = () => phys('Ruby', { color: '#e0102e', roughness: 0.05, clearcoat: 1, emissive: new THREE.Color('#8a0014'), emissiveIntensity: 0.55 });
const emerald = () => phys('Emerald', { color: '#12b878', roughness: 0.05, clearcoat: 1, emissive: new THREE.Color('#00583a'), emissiveIntensity: 0.6 });
const bone = () => phys('Bone', { color: '#fff4dc', roughness: 0.4, clearcoat: 0.4 });
const hole = () => mat('bpHole', () => new THREE.MeshStandardMaterial({ color: '#170d22', roughness: 0.6 }));
const steel = () => mat('bpSteel', () => new THREE.MeshStandardMaterial({ color: '#dfe6f2', metalness: 0.9, roughness: 0.18, envMapIntensity: 1.5 }));
const coinGold = () => mat('bpCoin', () => new THREE.MeshStandardMaterial({ color: '#ffc63c', metalness: 0.85, roughness: 0.28, emissive: '#7a4604', emissiveIntensity: 0.35 }));

const ball = () => once('bpBall', () => new THREE.SphereGeometry(1, 18, 12));
/** for everything smaller than a pea: there are hundreds of them */
const bead = () => once('bpBead', () => new THREE.SphereGeometry(1, 9, 6));
const ringG = (key: string, R: number, r: number, seg = 36) => once('bpR' + key, () => new THREE.TorusGeometry(R, r, 7, seg).rotateX(H));

/** a doubloon with a raised edge and a paw, lying flat */
const coinGeo = () =>
  once('bpCoinG', () =>
    lathe(
      [
        [0.001, -0.16],
        [0.94, -0.16],
        [1, -0.1],
        [1, 0.1],
        [0.94, 0.16],
        [0.82, 0.16],
        [0.78, 0.09],
        [0.001, 0.09],
      ],
      14,
    ),
  );

/** a frill of lace: `w` wide, hanging down `h`, with waves that open towards the edge */
const frill = (key: string, w: number, h: number, waves: number, out: number) =>
  once('bpF' + key, () =>
    slab(waves * 7, 6, (u, v, side) => {
      const x = (u * 2 - 1) * w * (0.62 + 0.38 * v);
      const wave = Math.sin(u * Math.PI * 2 * waves) * 0.034 * v;
      return V(x, -h * v + Math.cos(u * Math.PI * 2 * waves) * 0.014 * v, out * v + wave + 0.03 * (1 - (u * 2 - 1) ** 2) + (side ? 0.006 : 0));
    }),
  );

/** the skull of a cat over two crossed bones */
function jolly(parent: THREE.Object3D, k: number) {
  const g = new THREE.Group();
  g.scale.setScalar(k);
  parent.add(g);
  mesh(ball(), bone(), g, [0, 0.12, 0], [0, 0, 0], [0.56, 0.46, 0.25]);
  mesh(ball(), bone(), g, [0, -0.24, 0.03], [0, 0, 0], [0.32, 0.24, 0.2]);
  const bar = once('bpBone', () => new THREE.CapsuleGeometry(0.075, 1.5, 5, 10));
  for (const s of [1, -1]) {
    mesh(
      once('bpEar', () => new THREE.ConeGeometry(0.19, 0.4, 4).scale(1, 1, 0.5)),
      bone(),
      g,
      [0.36 * s, 0.56, 0],
      [0, 0, -0.35 * s],
    );
    mesh(ball(), hole(), g, [0.23 * s, 0.1, 0.19], [0, 0, 0.3 * s], [0.15, 0.17, 0.1]);
    mesh(ball(), ruby(), g, [0.23 * s, 0.1, 0.265], [0, 0, 0], [0.05, 0.055, 0.03]);
    mesh(bar, bone(), g, [0, -0.2, -0.16], [0, 0, 1.0 * s]);
    for (const e of [1, -1])
      for (const q of [1, -1])
        mesh(
          ball(),
          bone(),
          g,
          [Math.sin(1.0 * s) * -0.8 * e + Math.cos(1.0 * s) * 0.075 * q, -0.2 + Math.cos(1.0 * s) * 0.8 * e + Math.sin(1.0 * s) * 0.075 * q, -0.16],
          [0, 0, 0],
          [0.105, 0.105, 0.09],
        );
  }
  mesh(
    once('bpNoseG', () => new THREE.ConeGeometry(0.06, 0.1, 3).rotateX(Math.PI)),
    hole(),
    g,
    [0, -0.1, 0.24],
  );
  for (let i = -2; i <= 2; i++)
    mesh(
      once('bpTooth', () => new THREE.CapsuleGeometry(0.014, 0.13, 3, 5)),
      hole(),
      g,
      [i * 0.075, -0.33, 0.2],
    );
  return pack(g);
}

/** the ship's wheel, one unit in radius, facing +z */
function wheel(g: THREE.Object3D) {
  const hoop = (R: number, prof: [number, number][]) =>
    new THREE.LatheGeometry(
      prof.map(([a, b]) => new THREE.Vector2(R + a, b)),
      84,
    ).rotateX(H);
  const edge: [number, number][] = [
    [-0.075, -0.045],
    [0.075, -0.045],
    [0.09, 0],
    [0.075, 0.045],
    [-0.075, 0.045],
    [-0.09, 0],
    [-0.075, -0.045],
  ];
  mesh(
    once('bpRimG', () => uvs(hoop(0.74, edge), 6, 0.5)),
    wood(),
    g,
  );
  mesh(
    once('bpRimH', () =>
      uvs(
        hoop(
          0.27,
          edge.map(([a, b]): [number, number] => [a * 0.8, b * 1.15]),
        ),
        3,
        0.5,
      ),
    ),
    wood(),
    g,
  );
  for (const [R, r] of [
    [0.835, 0.014],
    [0.645, 0.014],
    [0.74, 0.011],
    [0.345, 0.012],
    [0.195, 0.014],
  ])
    for (const z of [0.045, -0.045])
      mesh(
        once(`bpHoop${R}`, () => new THREE.TorusGeometry(R, r, 5, 64)),
        gold(),
        g,
        [0, 0, R === 0.74 ? z * 1.05 : z * 0.92],
      );
  // eight spokes, turned on a lathe, with a handle outside the rim
  const spoke = once('bpSpoke', () =>
    lathe(
      [
        [0.028, 0.2],
        [0.05, 0.3],
        [0.03, 0.36],
        [0.042, 0.42],
        [0.052, 0.5],
        [0.042, 0.58],
        [0.03, 0.63],
        [0.046, 0.68],
        [0.046, 0.86],
        [0.028, 0.89],
        [0.04, 0.93],
        [0.056, 1.02],
        [0.052, 1.1],
        [0.034, 1.17],
        [0.001, 1.19],
      ],
      14,
    ),
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(spoke, wood(), g, [0, 0, 0], [0, 0, a]);
    const at = (d: number): [number, number, number] => [-Math.sin(a) * d, Math.cos(a) * d, 0];
    for (const [d, r] of [
      [0.385, 0.036],
      [0.625, 0.036],
      [0.895, 0.036],
    ])
      mesh(ringG('Sp', 0.036, 0.011, 18), gold(), g, at(d), [0, 0, a], [r / 0.036, 1, r / 0.036]);
    mesh(bead(), gold(), g, at(1.185), [0, 0, 0], [0.026, 0.026, 0.026]);
    // jewels on the rim, between the spokes
    const b = a + Math.PI / 8;
    const j = mesh(ball(), i % 2 ? emerald() : ruby(), g, [-Math.sin(b) * 0.74, Math.cos(b) * 0.74, 0.058], [0, 0, 0], [0.038, 0.038, 0.024]);
    j.userData.jewel = true;
    mesh(
      once('bpBezel', () => new THREE.TorusGeometry(0.042, 0.01, 6, 20)),
      gold(),
      g,
      [-Math.sin(b) * 0.74, Math.cos(b) * 0.74, 0.052],
    );
  }
}

/** a feather that lies over the ones below it */
const plumeGeo = () =>
  once('bpFeather', () =>
    slab(4, 8, (u, v, side) => {
      const w = 0.5 * Math.sin(Math.min(1, 0.12 + v * 0.88) * Math.PI) ** 0.55;
      const x = (u * 2 - 1) * w;
      return V(x, -v * 2.1, 0.16 * (1 - (u * 2 - 1) ** 2) + 0.12 * v * v + (side ? 0.05 : 0));
    }),
  );
/** Polly, on her feet at the origin, about 0.5 high */
function parrot(parent: THREE.Object3D) {
  const g = new THREE.Group();
  parent.add(g);
  const c = (key: string, color: string) => phys('P' + key, { color, roughness: 0.42, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.5, clearcoat: 0.3, side: THREE.DoubleSide });
  const [red, dark, blue, sky, sun] = [c('Red', '#f0283c'), c('Dark', '#b80f2c'), c('Blue', '#1f63e0'), c('Sky', '#2fc0e8'), c('Sun', '#ffc52e')];
  const body = new THREE.Group();
  g.add(body);
  mesh(ball(), red, body, [0, 0.19, 0], [0.16, 0, 0], [0.105, 0.155, 0.1]);
  mesh(ball(), sun, body, [0, 0.17, 0.032], [0.16, 0, 0], [0.076, 0.115, 0.078]);
  for (let r = 0; r < 4; r++)
    for (let i = -2 + (r % 2) * 0.5; i <= 2; i++) {
      const a = i * 0.42;
      mesh(plumeGeo(), r > 2 ? sun : red, body, [Math.sin(a) * 0.092, 0.265 - r * 0.045, Math.cos(a) * 0.09 + 0.012], [-0.16, a, 0], [0.036, 0.034, 0.036]);
    }
  // the tail: long and in every colour
  for (const [x, l, m] of [
    [0, 0.155, red],
    [-0.022, 0.135, blue],
    [0.022, 0.135, blue],
    [-0.036, 0.11, sky],
    [0.036, 0.11, sky],
    [0, 0.1, sun],
  ] as const)
    mesh(plumeGeo(), m, body, [x, 0.08, -0.07], [0.62, 0, x * 3], [0.034, l, 0.03]);
  for (const s of [1, -1]) for (const k of [-0.022, 0, 0.022]) mesh(bead(), c('Foot', '#57525f'), body, [0.042 * s + k, 0.012, 0.038 - Math.abs(k) * 0.4], [0, 0, 0], [0.011, 0.01, 0.026]);
  pack(body);
  const wings = ([1, -1] as const).map((s) => {
    const w = new THREE.Group();
    w.position.set(0.094 * s, 0.27, -0.012);
    g.add(w);
    for (let i = 0; i < 6; i++) mesh(plumeGeo(), blue, w, [0.008 * s, -0.035 - i * 0.012, -0.012 - i * 0.012], [0.3 + i * 0.07, H * s, 0.06 * s], [0.05, 0.1 - i * 0.006, 0.045]);
    for (let i = 0; i < 5; i++) mesh(plumeGeo(), sun, w, [0.016 * s, -0.018 - i * 0.004, 0.04 - i * 0.022], [0.24, H * s, 0.04 * s], [0.032, 0.05, 0.034]);
    for (let i = 0; i < 4; i++) mesh(plumeGeo(), red, w, [0.021 * s, 0.018, 0.034 - i * 0.022], [0.2, H * s, 0.02 * s], [0.034, 0.036, 0.036]);
    pack(w);
    return { w, s };
  });
  const head = new THREE.Group();
  head.position.set(0, 0.35, 0.03);
  g.add(head);
  mesh(ball(), red, head, [0, 0.03, 0], [0, 0, 0], [0.09, 0.088, 0.088]);
  for (const s of [1, -1]) {
    mesh(ball(), c('Face', '#fff6ee'), head, [0.048 * s, 0.032, 0.046], [0, 0.6 * s, 0], [0.043, 0.046, 0.03]);
    mesh(bead(), hole(), head, [0.062 * s, 0.045, 0.066], [0, 0.6 * s, 0], [0.018, 0.02, 0.012]);
    mesh(bead(), lace(), head, [0.066 * s, 0.052, 0.076], [0, 0, 0], [0.006, 0.006, 0.005]);
  }
  mesh(
    once('bpBeak', () => quill([V(0, 0.034, 0.066), V(0, 0.028, 0.118), V(0, -0.006, 0.134), V(0, -0.036, 0.118)], 0.034, (u) => 1 - 0.8 * u, 16, 10)),
    c('Beak', '#3a3040'),
    head,
  );
  mesh(bead(), c('Beak', '#3a3040'), head, [0, -0.012, 0.09], [0, 0, 0], [0.02, 0.014, 0.024]);
  for (let i = -1; i <= 1; i++) mesh(plumeGeo(), i ? dark : sun, head, [i * 0.016, 0.104, -0.02], [2.5, 0, i * 0.35], [0.026, 0.034 - Math.abs(i) * 0.006, 0.03]);
  // a hat of his own
  mesh(
    once('bpPHat', () =>
      lathe(
        [
          [0.075, 0],
          [0.086, 0.008],
          [0.058, 0.016],
          [0.055, 0.05],
          [0.04, 0.062],
          [0.001, 0.066],
        ],
        24,
      ),
    ),
    felt(),
    head,
    [0.012, 0.098, 0.012],
    [0.1, 0, -0.16],
  );
  mesh(
    once('bpPHatE', () => new THREE.TorusGeometry(0.084, 0.006, 6, 30).rotateX(H)),
    gold(),
    head,
    [0.013, 0.106, 0.013],
    [0.1, 0, -0.16],
  );
  pack(head);
  return { g, head, wings };
}

export const captainBlackpaw: SkinBuilder = (cat, parts) => {
  /* ---- the hat ---- */
  const hat = new THREE.Group();
  hat.position.set(0, -0.12, 0.02);
  hat.rotation.set(-0.12, 0, -0.05);
  hat.scale.setScalar(1.08);
  cat.anchors.headTop.add(hat);
  parts.push(hat);
  mesh(
    once('bpCrown', () =>
      lathe(
        [
          [0.375, 0.0],
          [0.385, 0.1],
          [0.38, 0.28],
          [0.345, 0.42],
          [0.22, 0.5],
          [0.001, 0.51],
        ],
        56,
      ),
    ),
    felt(),
    hat,
  );
  // the brim is folded up high in front and behind, and runs out in two points
  const brim = (a: number, v: number) => {
    const f = Math.abs(Math.cos(a)) ** 0.7;
    const front = Math.cos(a) > 0 ? 1 : 0.9;
    const r = 0.37 + (0.5 - 0.37 * f) * v ** 0.85;
    return V(Math.sin(a) * r, 0.0 - 0.055 * Math.sin(v * Math.PI) * (1 - f) + 0.5 * f * front * v ** 1.25 + 0.1 * (1 - f) * v * v, Math.cos(a) * r);
  };
  mesh(
    once('bpBrim', () =>
      slab(120, 11, (u, v, side) =>
        side
          ? brim(u * Math.PI * 2, v)
          : brim(u * Math.PI * 2, v)
              .add(V(0, 0.017, 0))
              .multiply(V(0.982, 1, 0.982)),
      ),
    ),
    felt(),
    hat,
  );
  // gold lace along the edge: a rope, a band and little loops
  const around = (n: number, v: number, off = 1) => Array.from({ length: n }, (_, i) => brim((i / n) * Math.PI * 2, v).multiply(V(off, 1, off)));
  mesh(
    once('bpBrimE', () => tube(around(110, 1), 0.023, 200, 7, true)),
    gold(),
    hat,
  );
  mesh(
    once('bpBrimS', () => tube(around(110, 0.82, 1.014), 0.0075, 200, 4, true)),
    gold(),
    hat,
  );
  for (let i = 0; i < 56; i++) {
    const p = brim(((i + 0.5) / 56) * Math.PI * 2, 0.905).multiply(V(1.014, 1, 1.014));
    mesh(bead(), gold(), hat, [p.x, p.y, p.z], [0, 0, 0], [0.0145, 0.0145, 0.0145]);
  }
  mesh(
    once('bpHatB', () =>
      lathe(
        [
          [0.383, 0.02],
          [0.398, 0.03],
          [0.398, 0.1],
          [0.388, 0.11],
        ],
        60,
      ),
    ),
    lining(),
    hat,
  );
  for (const y of [0.028, 0.104]) mesh(ringG('HatB', 0.398, 0.009, 60), gold(), hat, [0, y, 0]);
  pack(hat);
  const badge = new THREE.Group();
  badge.position.set(0, 0.235, 0.485);
  badge.rotation.x = -0.12;
  hat.add(badge);
  jolly(badge, 0.21);
  // the plumes: three, crimson, white and teal
  const plumes = (
    [
      [0.5, '#ff3f5c', '#ffc2cc', 0, 1.08],
      [0.42, '#fff4e6', '#ffffff', 0.32, 0.92],
      [0.36, '#16b0a8', '#b8fff4', -0.3, 0.84],
    ] as const
  ).map(([r, col, sheen, turn, k], i) => {
    const p = new THREE.Group();
    p.position.set(-0.38 - i * 0.016, 0.27 - i * 0.035, 0.08 - i * 0.06);
    p.scale.setScalar(k);
    hat.add(p);
    const pts = [V(0, 0, 0), V(-0.12, 0.24, -0.04), V(-0.3, 0.4, -0.14 - turn * 0.2), V(-0.52, 0.42, -0.28 - turn * 0.4), V(-0.7, 0.28, -0.4 - turn * 0.6), V(-0.76, 0.08, -0.46 - turn * 0.7)];
    mesh(
      once('bpPlume' + i, () => furGeo(pts, 0.05, { n: 430, len: 0.13 * (0.8 + r * 0.5), flat: 0.55, seed: 20 + i })),
      furMat('BpPlume' + i, col, sheen),
      p,
    );
    mesh(
      once('bpPlumeQ' + i, () => quill(pts, 0.014, (u) => 1 - 0.75 * u, 34, 6)),
      bone(),
      p,
      [0, 0.03, 0.035],
    );
    return p;
  });
  const pin = new THREE.Group();
  pin.position.set(-0.345, 0.27, 0.325);
  pin.rotation.y = -0.7;
  hat.add(pin);
  mesh(
    once('bpPin', () => new THREE.TorusGeometry(0.056, 0.015, 8, 28)),
    gold(),
    pin,
  );
  mesh(
    once('bpGem', () => new THREE.IcosahedronGeometry(0.047, 1).scale(1, 1, 0.55)),
    emerald(),
    pin,
    [0, 0, 0.006],
  );
  pack(pin);

  /* ---- a scarf under it, and what hangs from it ---- */
  const head = onHead(cat, parts);
  const low = (a: number) => 0.92 - 0.42 * (1 - Math.cos(a)) * 0.5;
  mesh(
    once('bpScarf', () =>
      slab(80, 5, (u, v, side) => {
        const a = u * Math.PI * 2;
        return headYP(a, low(a) + 0.24 * v, (side ? 0.036 : 0.008) + 0.012 * Math.sin(v * Math.PI));
      }),
    ),
    lining(),
    head,
  );
  mesh(
    once('bpScarfE', () =>
      tube(
        Array.from({ length: 64 }, (_, i) => (i / 64) * Math.PI * 2).map((a) => headYP(a, low(a) + 0.012, 0.03)),
        0.0125,
        120,
        6,
        true,
      ),
    ),
    gold(),
    head,
  );
  for (let i = 0; i < 30; i++) {
    const a = ((i + 0.5) / 30) * Math.PI * 2;
    const p = headYP(a, low(a) + 0.075, 0.04);
    mesh(bead(), lace(), head, [p.x, p.y, p.z], [0, 0, 0], [0.0165, 0.0165, 0.0165]);
  }
  // the knot and its two tails, on his right
  const knot = headYP(-1.72, 0.62, 0.05);
  mesh(ball(), lining(), head, [knot.x, knot.y, knot.z], [0, 0, 0.4], [0.062, 0.05, 0.05]);
  pack(head);
  const tails = [0, 1].map((i) => {
    const g = new THREE.Group();
    g.position.copy(knot);
    head.add(g);
    mesh(
      once('bpTail' + i, () =>
        slab(5, 14, (u, v, side) => {
          const w = 0.045 + 0.055 * v;
          return headYP(
            -1.76 - (i ? 0.2 : -0.04) * v - (u * 2 - 1) * w - 0.03 * Math.sin(v * 6 + i * 2),
            0.62 - 0.86 * v * (1 - i * 0.2),
            0.035 + 0.055 * v + 0.016 * Math.sin(v * 7 + i + u * 3) + (side ? 0.008 : 0),
          ).sub(knot);
        }),
      ),
      lining(),
      g,
    );
    const end = headYP(-1.76 - (i ? 0.2 : -0.04) - 0.03 * Math.sin(6 + i * 2), 0.62 - 0.9 * (1 - i * 0.2), 0.095).sub(knot);
    mesh(bead(), gold(), g, [end.x, end.y, end.z], [0, 0, 0], [0.022, 0.03, 0.022]);
    return g;
  });
  // strings of beads and coins on the other side
  const beads = new THREE.Group();
  const from = headYP(1.35, 0.72, 0.04);
  beads.position.copy(from);
  head.add(beads);
  [0, 1, 2].forEach((k) => {
    // they lie against his cheek
    const n = 9 - k * 2;
    const spot = (i: number) => headYP(1.24 + k * 0.13, 0.66 - i * 0.052, 0.03).sub(from);
    for (let i = 0; i < n; i++) {
      const p = spot(i);
      mesh(bead(), [gold(), ruby(), bone(), teal()][(i + k) % 4], beads, [p.x, p.y, p.z], [0, 0, 0], [0.021, 0.0245, 0.021]);
    }
    const p = spot(n + 0.55);
    mesh(coinGeo(), coinGold(), beads, [p.x, p.y, p.z], [0, 0, H], [0.048, 0.048, 0.048]);
  });
  pack(beads);
  // a great gold ring by his other ear
  const hook = headYP(-1.38, 0.6, 0.05);
  const earring = new THREE.Group();
  earring.position.copy(hook);
  head.add(earring);
  mesh(
    once('bpEarR', () => new THREE.TorusGeometry(0.082, 0.0155, 9, 36)),
    gold(),
    earring,
    [-0.03, -0.085, 0],
    [0, -0.9, 0],
  );
  mesh(bead(), ruby(), earring, [-0.034, -0.176, 0], [0, 0, 0], [0.024, 0.03, 0.024]);
  pack(earring);

  /* ---- shirt, sash and coat ---- */
  const under = bodyShell(cat, shirt(), 0.022, 0.99);
  under.geometry = once('bpShirtG', () => uvs(under.geometry.clone(), 1, 2.6));
  parts.push(under);
  const body = group(cat.anchors.body, parts);
  mesh(
    once('bpBreech', () =>
      lathe(
        [
          [0.55, 0],
          [0.668, 0.1],
          [0.705, 0.28],
          [0.7, 0.33],
        ],
        56,
      ),
    ),
    hide(),
    body,
  );
  mesh(
    once('bpSash', () => {
      const g = lathe(
        [
          [0.69, 0.27],
          [0.742, 0.28],
          [0.735, 0.315],
          [0.748, 0.335],
          [0.735, 0.365],
          [0.74, 0.39],
          [0.72, 0.42],
          [0.68, 0.43],
        ],
        72,
      );
      const q = g.getAttribute('position');
      for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + 0.018 * Math.sin(Math.atan2(q.getX(i), q.getZ(i)) * 3 + 0.6));
      g.computeVertexNormals();
      return g;
    }),
    teal(),
    body,
  );
  // the coat is open in front
  const open = 0.5;
  const coatAt = (y: number) => bodyR(y) + 0.062 + 0.03 * Math.max(0, 0.5 - y);
  const COAT = [0.0, 0.1, 0.22, 0.34, 0.5, 0.66, 0.8, 0.9, 0.96];
  mesh(
    once('bpCoat', () =>
      uvs(
        lathe(
          COAT.map((y): [number, number] => [coatAt(y), y]),
          70,
          open,
          Math.PI * 2 - open * 2,
        ),
        3.2,
        1.5,
      ),
    ),
    velvet(),
    body,
  );
  for (const s of [1, -1]) {
    // the lapel: turned back, red inside, gold all along
    const at = (u: number, v: number) => {
      const y = 0.94 - 0.92 * v;
      const wide = 0.3 * Math.sin(Math.min(1, 0.22 + 0.78 * (1 - v)) * H) + 0.04;
      const a = open + u * wide;
      return V(Math.sin(a) * (coatAt(y) + 0.02 + 0.028 * Math.sin(u * Math.PI)) * s, y, Math.cos(a) * (coatAt(y) + 0.02 + 0.028 * Math.sin(u * Math.PI)));
    };
    mesh(
      once('bpLapel' + s, () => slab(8, 18, (u, v, side) => at(s > 0 ? u : 1 - u, v).multiply(side ? V(1.012, 1, 1.012) : V(1, 1, 1)))),
      lining(),
      body,
    );
    mesh(
      once('bpLapelE' + s, () =>
        tube(
          Array.from({ length: 22 }, (_, i) => at(1, i / 21).multiply(V(1.015, 1, 1.015))),
          0.0145,
          66,
          7,
        ),
      ),
      gold(),
      body,
    );
    mesh(
      once('bpLapelI' + s, () =>
        tube(
          Array.from({ length: 22 }, (_, i) => at(0, i / 21).multiply(V(1.012, 1, 1.012))),
          0.0135,
          66,
          7,
        ),
      ),
      gold(),
      body,
    );
    // buttons with a braid of gold cord
    for (let i = 0; i < 5; i++) {
      const p = at(0.5, 0.13 + i * 0.17).multiply(V(1.045, 1, 1.045));
      const b = mesh(
        once('bpButton', () =>
          lathe(
            [
              [0.001, 0.02],
              [0.022, 0.018],
              [0.034, 0.008],
              [0.038, -0.004],
              [0.034, -0.012],
            ],
            18,
          ).rotateX(H),
        ),
        gold(),
        body,
        [p.x, p.y, p.z],
      );
      b.rotation.y = Math.atan2(p.x, p.z);
      mesh(
        once('bpBraid' + s + i, () =>
          tube(
            [at(0.12, 0.13 + i * 0.17), at(0.5, 0.115 + i * 0.17), at(0.9, 0.13 + i * 0.17)].map((q) => q.multiply(V(1.035, 1, 1.035))),
            0.0085,
            16,
            6,
          ),
        ),
        gold(),
        body,
      );
    }
  }
  pack(body);
  // the ends of the sash
  const ends = [0, 1].map((i) => {
    const g = group(cat.anchors.body, parts, [0.2 + i * 0.09, 0.33, 0.745 - i * 0.035], [-0.06, 0.25, 0.08 + i * 0.16]);
    mesh(
      once('bpEnd' + i, () => slab(6, 12, (u, v, side) => V((u * 2 - 1) * (0.045 + 0.03 * v), -0.27 * v, 0.02 * Math.sin(v * 5 + u * 4) + 0.035 * v + (side ? 0.008 : 0)))),
      teal(),
      g,
    );
    for (let k = -2; k <= 2; k++)
      mesh(
        once('bpFringe', () => new THREE.CapsuleGeometry(0.008, 0.045, 3, 6)),
        gold(),
        g,
        [k * 0.029, -0.295, 0.035],
      );
    return pack(g);
  });

  /* ---- a belt across the chest, with a great buckle ---- */
  const strap = group(cat.anchors.body, parts);
  const way = (u: number, side: number, off: number) => {
    const y = 0.9 - 0.62 * u;
    const a = -0.92 + 1.86 * u;
    return onBody(a, y + side * 0.046, off + 0.055 - 0.012 * Math.abs(side));
  };
  mesh(
    once('bpStrap', () => slab(44, 4, (u, v, side) => way(u, v * 2 - 1, side ? 0.022 : 0.004))),
    hide(),
    strap,
  );
  for (const s of [1, -1])
    mesh(
      once('bpStrapE' + s, () =>
        tube(
          Array.from({ length: 30 }, (_, i) => way(i / 29, s * 0.93, 0.022)),
          0.0075,
          70,
          6,
        ),
      ),
      gold(),
      strap,
    );
  for (let i = 0; i < 13; i++) {
    if (i > 4 && i < 8) continue;
    const p = way((i + 0.5) / 13, 0, 0.026);
    mesh(bead(), gold(), strap, [p.x, p.y, p.z], [0, 0, 0], [0.014, 0.014, 0.014]);
  }
  pack(strap);
  const at = way(0.5, 0, 0.03);
  const buckle = group(cat.anchors.body, parts, [at.x, at.y, at.z], [0.2, 0.02, -0.55]);
  mesh(
    once('bpBuckle', () => {
      const s = new THREE.Shape();
      const w = 0.1;
      const h = 0.085;
      const r = 0.03;
      s.moveTo(-w + r, -h);
      s.lineTo(w - r, -h);
      s.quadraticCurveTo(w, -h, w, -h + r);
      s.lineTo(w, h - r);
      s.quadraticCurveTo(w, h, w - r, h);
      s.lineTo(-w + r, h);
      s.quadraticCurveTo(-w, h, -w, h - r);
      s.lineTo(-w, -h + r);
      s.quadraticCurveTo(-w, -h, -w + r, -h);
      const q = new THREE.Path();
      q.ellipse(0, 0, 0.062, 0.052, 0, Math.PI * 2);
      s.holes.push(q);
      return cutout(s, 0.016, 0.012, 8, 3);
    }),
    gold(),
    buckle,
  );
  mesh(
    once('bpProng', () => new THREE.CapsuleGeometry(0.0085, 0.12, 4, 8).rotateZ(H)),
    gold(),
    buckle,
    [0.01, 0, 0.022],
  );
  for (const [x, y] of [
    [-0.082, 0.066],
    [0.082, 0.066],
    [-0.082, -0.066],
    [0.082, -0.066],
  ])
    mesh(bead(), ruby(), buckle, [x, y, 0.03], [0, 0, 0], [0.0125, 0.0125, 0.009]);
  pack(buckle);

  /* ---- lace at the throat, with a ruby ---- */
  const throat = group(cat.anchors.neck, parts, [0, -0.045, 0.47], [-0.2, 0, 0]);
  for (let i = 3; i >= 0; i--) mesh(frill('Jab' + i, 0.105 + i * 0.026, 0.13 + i * 0.016, 3, 0.05), lace(), throat, [0, -0.035 - i * 0.068, 0.028 + i * 0.016 - 0.008 * i * i]);
  mesh(
    once('bpCollar', () => {
      const g = new THREE.TorusGeometry(0.42, 0.055, 10, 96).rotateX(H);
      const q = g.getAttribute('position');
      for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) * 0.9 + 0.017 * Math.sin(Math.atan2(q.getX(i), q.getZ(i)) * 30));
      g.computeVertexNormals();
      return g;
    }),
    lace(),
    throat,
    [0, 0.045, -0.48],
    [0.2, 0, 0],
  );
  mesh(
    once('bpBrooch', () => new THREE.IcosahedronGeometry(0.05, 1).scale(1, 1.15, 0.5)),
    ruby(),
    throat,
    [0, -0.012, 0.075],
  );
  mesh(
    once('bpBroochE', () => new THREE.TorusGeometry(0.056, 0.013, 8, 30).scale(1, 1.15, 1)),
    gold(),
    throat,
    [0, -0.012, 0.068],
  );
  for (let i = 0; i < 12; i++) mesh(bead(), bone(), throat, [Math.cos((i / 12) * Math.PI * 2) * 0.075, -0.012 + Math.sin((i / 12) * Math.PI * 2) * 0.085, 0.064], [0, 0, 0], [0.0095, 0.0095, 0.0095]);
  pack(throat);

  /* ---- epaulettes ---- */
  const shoulders = ([1, -1] as const).map((s) => {
    const g = group(cat.anchors.body, parts, [0.47 * s, 0.86, 0.09]);
    g.rotation.set(0.1, 0, -0.42 * s);
    mesh(
      once('bpEpT', () =>
        lathe(
          [
            [0.001, 0.055],
            [0.09, 0.05],
            [0.15, 0.03],
            [0.172, 0.0],
            [0.16, -0.02],
            [0.001, -0.02],
          ],
          36,
        ),
      ),
      velvet(),
      g,
    );
    mesh(ringG('Ep', 0.166, 0.021, 40), gold(), g, [0, 0.004, 0]);
    mesh(ringG('Ep2', 0.115, 0.01, 36), gold(), g, [0, 0.043, 0]);
    clasp(g, [0, 0.055, 0], [-H, 0, 0], 0.07);
    // heavy golden fringe
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      if (Math.sin(a) * s < -0.55) continue;
      const m = mesh(
        once('bpBullion', () =>
          lathe(
            [
              [0.001, -0.17],
              [0.0145, -0.165],
              [0.0165, -0.12],
              [0.012, -0.05],
              [0.011, 0],
            ],
            8,
          ),
        ),
        gold(),
        g,
        [Math.sin(a) * 0.17, -0.005, Math.cos(a) * 0.17],
      );
      m.rotation.set(Math.cos(a) * -0.22, 0, Math.sin(a) * 0.22 + 0.1 * s);
    }
    return { g: pack(g), s };
  });

  /* ---- the cloak behind ---- */
  const back = group(cat.anchors.neck, parts, [0, 0, -0.03]);
  const d = drape({
    arc: 3.55,
    path: [
      [0.42, -0.03],
      [0.58, -0.17],
      [0.76, -0.44],
      [0.9, -0.7],
      [1.08, -0.87],
      [1.3, -0.905],
    ],
    folds: 9,
    amp: 0.07,
    nu: 90,
    nv: 20,
  });
  const cloak = once('bpCloak', () => {
    const uv = d.geo.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 1.9);
    return d.geo;
  });
  mesh(cloak, cloakVelvet(), back);
  // its broad golden border follows the folds
  mesh(
    once('bpCloakH', () => {
      const n = 90;
      const lines = Array.from({ length: n + 1 }, (_, i) => d.line(i / n));
      const spot = (i: number, v: number) => {
        const l = lines[i];
        const x = v * (l.length - 1);
        const k = Math.min(l.length - 2, Math.floor(x));
        return l[k].clone().lerp(l[k + 1], x - k);
      };
      const g = slab(n, 5, (u, v, side) => {
        const p = spot(Math.round(u * n), 0.82 + 0.17 * v);
        return p.add(V(0, side ? 0.014 : 0.003, 0)).multiply(side ? V(1.012, 1, 1.012) : V(1, 1, 1));
      });
      // the pattern runs along it
      const q = g.getAttribute('uv');
      if (q) for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * 15, q.getY(i));
      return g;
    }),
    hem(),
    back,
  );
  mesh(
    once('bpCloakE', () => tube(d.hem, 0.018, 240, 6)),
    gold(),
    back,
  );
  mesh(
    once('bpCloakL', () => tube(d.left, 0.015, 60, 6)),
    gold(),
    back,
  );
  mesh(
    once('bpCloakR', () => tube(d.right, 0.015, 60, 6)),
    gold(),
    back,
  );
  chain(back, V(0.36, -0.08, 0.5), V(-0.36, -0.08, 0.5), 0.09, 17, 0.024);
  pack(back);

  /* ---- legs ---- */
  frontLegs(cat, parts, (g, side) => {
    mesh(
      once('bpSleeve', () =>
        uvs(
          cuff('bpSleeve0', [
            [0.12, 0.03],
            [0.17, -0.07],
            [0.172, -0.24],
            [0.158, -0.36],
            [0.15, -0.4],
          ]).clone(),
          1,
          1.35,
        ),
      ),
      shirt(),
      g,
    );
    // a wide cuff, turned back
    mesh(
      cuff(
        'bpCuff',
        [
          [0.158, -0.3],
          [0.2, -0.29],
          [0.222, -0.31],
          [0.2, -0.45],
          [0.17, -0.475],
          [0.15, -0.46],
        ],
        34,
      ),
      lining(),
      g,
    );
    mesh(ringG('Cuff', 0.212, 0.0145, 38), gold(), g, [0, -0.3, 0]);
    mesh(ringG('CuffL', 0.178, 0.013, 36), gold(), g, [0, -0.468, 0]);
    for (const y of [-0.345, -0.39, -0.433]) mesh(bead(), gold(), g, [0.045 * side, y, 0.208 + (y + 0.39) * 0.12], [0, 0, 0], [0.0175, 0.0175, 0.012]);
    // lace falls over his paw
    mesh(
      once('bpLaceC', () => {
        const q = lathe(
          [
            [0.205, -0.6],
            [0.168, -0.53],
            [0.142, -0.47],
          ],
          132,
        );
        const p = q.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          const a = Math.atan2(p.getX(i), p.getZ(i));
          const k = (-0.47 - p.getY(i)) / 0.13;
          const r = 1 + 0.085 * k * Math.sin(a * 11);
          p.setXYZ(i, p.getX(i) * r, p.getY(i) + 0.012 * k * Math.cos(a * 11), p.getZ(i) * r);
        }
        q.computeVertexNormals();
        return q;
      }),
      lace(),
      g,
    );
    // rings around his toes
    for (const [x, m] of [
      [-0.062, ruby()],
      [0.062, emerald()],
    ] as const) {
      mesh(
        once('bpToe', () => new THREE.TorusGeometry(0.04, 0.0105, 6, 20)),
        gold(),
        g,
        [x, -0.722, 0.148],
        [0.35, x * 3, 0],
      );
      mesh(bead(), m, g, [x * 1.02, -0.682, 0.165], [0, 0, 0], [0.0175, 0.0145, 0.0175]);
    }
  });
  hindParts(cat, parts, velvet(), hide());
  for (const p of [cat.pawBL, cat.pawBR]) {
    parts.push(
      mesh(
        once('bpBootE', () => new THREE.TorusGeometry(1.14, 0.1, 6, 30).rotateX(H)),
        gold(),
        p,
        [0, 0.2, 0],
      ),
    );
    parts.push(
      mesh(
        once('bpBootB', () =>
          cutout(
            new THREE.Shape(
              [
                [-0.5, -0.36],
                [0.5, -0.36],
                [0.5, 0.36],
                [-0.5, 0.36],
              ].map(([x, y]) => new THREE.Vector2(x, y)),
            ),
            0.1,
            0.07,
            2,
          ),
        ),
        gold(),
        p,
        [0, 0.72, 0.72],
        [-0.75, 0, 0],
        [0.9, 0.9, 0.9],
      ),
    );
  }

  /* ---- his cutlass ---- */
  const blade = group(cat.anchors.body, parts, [0.79, 0.4, 0.1], [0.5, 0.0, 0.42]);
  mesh(
    once('bpSheath', () => quill([V(0, 0, 0), V(0.0, -0.22, -0.06), V(0, -0.42, -0.17), V(0, -0.56, -0.31)], 0.046, (u) => 1 - 0.3 * u, 24, 10)),
    hide(),
    blade,
  );
  for (const [p, r] of [
    [V(0, -0.02, 0), 0.05],
    [V(0, -0.24, -0.068), 0.047],
    [V(0, -0.55, -0.3), 0.036],
  ] as const)
    mesh(ball(), gold(), blade, [p.x, p.y, p.z], [0, 0, 0], [r, r * 0.8, r]);
  mesh(
    once('bpGrip', () => new THREE.CapsuleGeometry(0.024, 0.13, 4, 10)),
    hide(),
    blade,
    [0, 0.115, 0.012],
    [0.1, 0, 0],
  );
  mesh(
    once('bpGuard', () => new THREE.SphereGeometry(0.1, 24, 10, 0, Math.PI * 2, 0, H).rotateX(Math.PI)),
    gold(),
    blade,
    [0, 0.085, 0.012],
    [0, 0, 0],
    [0.72, 0.5, 1],
  );
  mesh(
    once('bpBow', () => tube([V(0, 0.05, 0.1), V(0, 0.12, 0.13), V(0, 0.2, 0.09), V(0, 0.215, 0.03)], 0.0135, 20, 7)),
    gold(),
    blade,
  );
  mesh(bead(), ruby(), blade, [0, 0.215, 0.022], [0, 0, 0], [0.03, 0.028, 0.03]);
  mesh(
    once('bpShine', () => new THREE.BoxGeometry(0.02, 0.05, 0.06)),
    steel(),
    blade,
    [0, 0.03, 0.004],
  );
  pack(blade);

  /* ---- the wheel of his ship, behind him ---- */
  const helm = group(cat.root, parts, [0, 1.28, -0.9], [-0.05, 0, 0], 0.98);
  wheel(helm);
  pack(helm);
  const hub = new THREE.Group();
  hub.position.z = 0.02;
  helm.add(hub);
  clasp(hub, [0, 0, 0.02], [0, 0, 0], 0.19);

  /* ---- the treasure, and Polly on top of it ---- */
  const hoard = group(cat.root, parts, [-1.03, 0, 0.32], [0, 0.42, 0]);
  const rnd = dice(41);
  const box = once('bpBox', () => uvs(new THREE.BoxGeometry(0.52, 0.25, 0.36), 1, 1));
  mesh(box, wood(), hoard, [0, 0.135, 0]);
  for (const x of [-0.235, 0, 0.235])
    mesh(
      once('bpStrip', () => new THREE.BoxGeometry(0.045, 0.27, 0.385)),
      gold(),
      hoard,
      [x, 0.137, 0],
    );
  for (const y of [0.018, 0.255])
    mesh(
      once('bpStrip2', () => new THREE.BoxGeometry(0.545, 0.03, 0.385)),
      gold(),
      hoard,
      [0, y, 0],
    );
  // the lid stands open
  mesh(
    once('bpLid', () => new THREE.CylinderGeometry(0.19, 0.19, 0.52, 26, 1, false, 0, Math.PI).rotateZ(H).rotateX(-H)),
    wood(),
    hoard,
    [0, 0.31, -0.215],
    [-1.18, 0, 0],
    [1, 0.75, 1],
  );
  for (const x of [-0.235, 0, 0.235])
    mesh(
      once('bpLidS', () => new THREE.TorusGeometry(0.193, 0.014, 6, 24, Math.PI).rotateY(H)),
      gold(),
      hoard,
      [x, 0.31, -0.215],
      [-1.18, 0, 0],
      [1, 0.75, 1],
    );
  mesh(
    once('bpLock', () => new THREE.CapsuleGeometry(0.038, 0.03, 4, 12)),
    gold(),
    hoard,
    [0, 0.2, 0.195],
  );
  mesh(bead(), hole(), hoard, [0, 0.2, 0.23], [0, 0, 0], [0.011, 0.018, 0.006]);
  // a mountain of coins, and some that rolled away
  mesh(ball(), coinGold(), hoard, [0, 0.24, 0.0], [0, 0, 0], [0.235, 0.105, 0.155]);
  for (let i = 0; i < 58; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd());
    mesh(
      coinGeo(),
      coinGold(),
      hoard,
      [Math.cos(a) * r * 0.225, 0.262 + 0.085 * (1 - r * r) + rnd() * 0.012, Math.sin(a) * r * 0.148],
      [(rnd() - 0.5) * 1.3, rnd() * 3, (rnd() - 0.5) * 1.3],
      [0.041, 0.041, 0.041],
    );
  }
  for (const [x, z, y, tx, tz] of [
    [0.34, 0.2, 0.01, 0, 0],
    [0.4, 0.29, 0.01, 0.1, 0],
    [0.37, 0.24, 0.024, 0.16, 0.1],
    [0.12, 0.29, 0.01, 0, 0],
    [0.2, 0.35, 0.01, 0, 0.1],
    [0.16, 0.315, 0.025, 0.2, 0],
    [-0.16, 0.27, 0.01, 0, 0],
    [-0.3, 0.24, 0.042, H, 0.3],
    [0.03, 0.25, 0.04, H - 0.25, -0.4],
  ])
    mesh(coinGeo(), coinGold(), hoard, [x, y, z], [tx, 0, tz], [0.044, 0.044, 0.044]);
  const jewel = once('bpJewel', () => new THREE.OctahedronGeometry(1, 0));
  for (const [x, y, z, m, k] of [
    [-0.12, 0.345, 0.075, ruby(), 0.046],
    [0.13, 0.335, 0.085, emerald(), 0.05],
    [0.31, 0.04, 0.31, ruby(), 0.04],
    [-0.07, 0.03, 0.31, emerald(), 0.034],
  ] as const)
    mesh(jewel, m, hoard, [x, y, z], [0.4, x * 5, 0.3], [k, k * 1.15, k]);
  // pearls over the edge
  for (let i = 0; i < 15; i++) {
    const u = i / 14;
    mesh(bead(), bone(), hoard, [0.17 + 0.06 * Math.sin(u * 3), 0.31 - 0.24 * u * u, 0.12 + 0.105 * Math.sin(Math.min(1, u * 1.8) * H)], [0, 0, 0], [0.0165, 0.0165, 0.0165]);
  }
  pack(hoard);
  const polly = parrot(hoard);
  polly.g.position.set(-0.03, 0.335, -0.005);
  polly.g.rotation.y = 0.1;
  polly.g.scale.setScalar(1.18);

  /* ---- light and air ---- */
  const rose = floorLight(cat, parts, compassFloor(), '#ffd98a', 2.75);
  const coins = drift(cat.root, parts, {
    map: coinDot(),
    colors: ['#ffffff', '#fff0c0', '#ffffff'],
    n: 17,
    inner: 0.75,
    radius: 1.35,
    height: 2.5,
    size: 0.085,
    speed: -0.13,
    swirl: 0.3,
    sway: 0.05,
    spin: 1.2,
    flip: true,
  });
  const spray = embers(cat.root, parts, { color: '#1fc8b8', hot: '#eafff8', n: 24, radius: 1.15, height: 2.1, size: 0.036, speed: 0.16, swirl: 0.4 });

  return (t) => {
    // he holds his course, more or less
    helm.rotation.z = Math.sin(t * 0.55) * 0.32 + Math.sin(t * 1.3) * 0.06;
    rose.rotation.z = Math.sin(t * 0.22) * 0.5;
    plumes.forEach((p, i) => {
      p.rotation.z = Math.sin(t * 1.4 - i * 0.6) * 0.055;
      p.rotation.y = Math.sin(t * 1.05 - i * 0.5) * 0.06;
    });
    tails.forEach((g, i) => {
      g.rotation.x = Math.sin(t * 1.9 + i * 1.3) * 0.08;
      g.rotation.z = -0.05 + Math.sin(t * 1.5 + i) * 0.05;
    });
    beads.rotation.x = Math.sin(t * 2.1) * 0.08;
    earring.rotation.z = Math.sin(t * 2.3 + 1) * 0.1;
    ends.forEach((g, i) => (g.rotation.x = -0.06 + Math.sin(t * 1.7 + i) * 0.05));
    for (const { g, s } of shoulders) g.rotation.x = 0.1 + Math.sin(t * 1.5 + s) * 0.02;
    // Polly looks around in little jerks, and stretches her wings now and then
    const k = Math.floor(t * 0.9);
    const e = Math.min(1, (t * 0.9 - k) * 6);
    const pose = (n: number) => [Math.sin(n * 12.9) * 0.85, Math.sin(n * 7.3) * 0.28] as const;
    const [a, b] = [pose(k - 1), pose(k)];
    polly.head.rotation.set(0, a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e);
    const beat = Math.max(0, Math.sin(t * 0.7) - 0.86) / 0.14;
    for (const { w, s } of polly.wings) w.rotation.set(0, 0, s * (0.05 + beat * (0.95 + Math.sin(t * 24) * 0.5)));
    polly.g.position.y = 0.335 + Math.abs(Math.sin(t * 2.2)) * 0.008 + beat * 0.03;
    coins(t);
    spray(t);
  };
};
