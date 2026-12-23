/** Moonwing Monarch: king of the forest at night, with wings of moonlit glass, a crown of branches and a moon of his own. */
import * as THREE from 'three';
import { addRim } from '../../three/builder';
import { H, V, bodyR, cuff, dice, drift, floorLight, frontLegs, group, hindParts, lathe, mat, onBody, uvs, type SkinBuilder } from '../dress';
import { bodyShell, drape, embers, faceOut, glowSprite, headYP, lit, mesh, once, onHead, pack, quill, tube } from '../parts';
import { fairyRing, leafCloth, leafDot, moonWing, petalDot, wingLine } from './fabrics';

type RGB = [string, string, string];
const TAU = Math.PI * 2;
const phys = (key: string, o: THREE.MeshPhysicalMaterialParameters) => mat('mw' + key, () => new THREE.MeshPhysicalMaterial(o));
const green = () => leafCloth('glade', ['#0a3036', '#1f7a62', '#2f9c6a', '#b6f58c']);
const violet = () => leafCloth('night', ['#170b42', '#3f2596', '#5b3cc4', '#c59bff']);
const scales = () =>
  phys('Scales', { map: green(), roughness: 0.42, sheen: 1, sheenColor: new THREE.Color('#d8ffb0'), sheenRoughness: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
const dusk = () => phys('Dusk', { map: violet(), roughness: 0.45, sheen: 1, sheenColor: new THREE.Color('#ffb8ff'), sheenRoughness: 0.35, clearcoat: 0.3, side: THREE.DoubleSide });
const mantle = () => phys('Mantle', { map: violet(), roughness: 0.45, sheen: 1, sheenColor: new THREE.Color('#ffb8ff'), sheenRoughness: 0.35, side: THREE.DoubleSide, vertexColors: true });
/** petals and leaves carry their own colours, from root to tip */
const petalM = () =>
  mat('mwPetal', () => {
    const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.4, side: THREE.DoubleSide });
    addRim(m, 0.55, new THREE.Color('#d0b8ff'));
    return m;
  });
const bark = () => phys('Bark', { color: '#e9dcc0', roughness: 0.38, metalness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.25 });
const vine = () => phys('Vine', { color: '#d9b45a', metalness: 0.85, roughness: 0.25, envMapIntensity: 1.5 });
const moon = () => mat('mwMoon', () => lit('#fff0b8', 0.95));
const mint = () => mat('mwMint', () => lit('#7dffce', 1.15));
const lilac = () => mat('mwLilac', () => lit('#c79bff', 0.95));
const pollen = () => mat('mwPollen', () => lit('#ffdf6b', 1.0));
const opal = () => phys('Opal', { color: '#dff4ff', roughness: 0.06, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8, emissive: new THREE.Color('#7fd8ff'), emissiveIntensity: 0.42 });
const stalk = () => phys('Stalk', { color: '#f3ecff', roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#c9b0ff') });

const ball = () => once('mwBall', () => new THREE.SphereGeometry(1, 10, 7));

/** colours along `v`, painted into the corners of a shape */
function paint<T extends THREE.BufferGeometry>(g: T, [a, b, c]: RGB): T {
  const uv = g.getAttribute('uv');
  const [A, B, C] = [a, b, c].map((x) => new THREE.Color(x));
  const col = new Float32Array(uv.count * 3);
  const t = new THREE.Color();
  for (let i = 0; i < uv.count; i++) {
    const v = uv.getY(i);
    // a darker line down the middle
    const rib = 1 - 0.28 * Math.exp(-(((uv.getX(i) - 0.5) / 0.07) ** 2));
    if (v < 0.5) t.lerpColors(A, B, v * 2);
    else t.lerpColors(B, C, v * 2 - 1);
    col.set([t.r * rib, t.g * rib, t.b * rib], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
/** a petal, one long: it grows up along +y from the origin and bends towards +z. One thin layer: there are hundreds of them. */
const petal = (key: string, wide: number, bend: number, c: RGB, point = 0.5, wave = 0, nu = 4, nv = 6) =>
  once('mwP' + key, () => {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv);
    const uv = g.getAttribute('uv');
    const pos = g.getAttribute('position');
    for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i) * 2 - 1;
      const v = uv.getY(i);
      const w = wide * Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * v ** 0.8)) ** point;
      pos.setXYZ(i, x * w, v - 0.25 * bend * bend * v * v, bend * v * v * 0.6 + 0.35 * wide * x * x + wave * Math.sin(v * 9 + x * 2) * Math.abs(x));
    }
    g.computeVertexNormals();
    return paint(g, c);
  });
const LEAF: RGB = ['#0c4a44', '#2fa56a', '#d2ff8e'];
const FERN: RGB = ['#0a3a4a', '#1f8f86', '#8ff5cf'];
const PINK: RGB = ['#8a2ad0', '#ef7fe6', '#ffe6fb'];
const PLUM: RGB = ['#2a1478', '#7a4ae0', '#d9b0ff'];
const SKY: RGB = ['#2a3ac0', '#6ab4ff', '#e4fbff'];
const CREAM: RGB = ['#ffb84a', '#fff0b0', '#ffffff'];
const leaf = () => petal('Leaf', 0.24, 0.5, LEAF, 0.8);
const fern = () => petal('Fern', 0.22, 0.45, FERN, 0.8);

/** a flower that looks along +z */
function flower(parent: THREE.Object3D, p: THREE.Vector3, r: number, c: 'pink' | 'plum' | 'sky' | 'cream', turn: (o: THREE.Object3D) => void) {
  const g = new THREE.Group();
  g.position.copy(p);
  g.scale.setScalar(r);
  parent.add(g);
  turn(g);
  g.updateMatrixWorld(true);
  const geo = petal('F' + c, 0.36, 0.85, { pink: PINK, plum: PLUM, sky: SKY, cream: CREAM }[c], 0.55, 0.03, 4, 5);
  for (let i = 0; i < 5; i++) mesh(geo, petalM(), g, [0, 0, 0], [0.42, 0, 0]).rotation.set(0.3, 0, (i / 5) * TAU, 'ZXY');
  for (let i = 0; i < 5; i++) mesh(geo, petalM(), g, [0, 0, 0.05], [0, 0, 0], [0.62, 0.62, 0.62]).rotation.set(0.75, 0, ((i + 0.5) / 5) * TAU, 'ZXY');
  mesh(ball(), pollen(), g, [0, 0, 0.17], [0, 0, 0], [0.15, 0.15, 0.13]);
  pack(g);
  return g;
}
/** a small toadstool with a cap that gives light */
function toadstool(parent: THREE.Object3D, x: number, z: number, h: number, r: number, m: THREE.Material, y = 0, tilt = 0) {
  mesh(
    once('mwStalk', () =>
      lathe(
        [
          [0.3, 0],
          [0.2, 0.16],
          [0.16, 0.6],
          [0.2, 1],
        ],
        14,
      ),
    ),
    stalk(),
    parent,
    [x, y, z],
    [0, 0, tilt],
    [r * 1.1, h, r * 1.1],
  );
  const [tx, ty] = [x - Math.sin(tilt) * h, y + Math.cos(tilt) * h];
  mesh(
    once('mwCap', () =>
      lathe(
        [
          [0.001, 0.72],
          [0.36, 0.66],
          [0.7, 0.46],
          [0.94, 0.14],
          [1, -0.02],
          [0.9, -0.08],
          [0.2, 0.05],
        ],
        18,
      ),
    ),
    m,
    parent,
    [tx, ty - r * 0.05, z],
    [0, 0, tilt],
    [r, r, r],
  );
  mesh(
    once('mwGill', () => new THREE.TorusGeometry(0.24, 0.05, 4, 12).rotateX(H)),
    stalk(),
    parent,
    [tx, ty - r * 0.35, z],
    [0, 0, tilt],
    [r, r, r],
  );
  for (const [a, b] of [
    [0.4, 0.5],
    [1.7, 0.75],
    [2.9, 0.45],
    [4.1, 0.7],
    [5.3, 0.62],
  ])
    mesh(ball(), moon(), parent, [tx + Math.sin(a) * b * r, ty + (0.7 - 0.5 * b * b) * r, z + Math.cos(a) * b * r], [0, 0, 0], [r * 0.12, r * 0.07, r * 0.12]);
}

/** one wing in a bowl shape: a fan of rows from its root to its edge */
const wingGeo = (hind: boolean, steps = 100, rows = 11) =>
  once('mwWing' + hind + steps, () => {
    const edge = wingLine(hind, steps);
    const [rx, ry] = hind ? [0, 0.11] : [0, 0.89];
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    edge.forEach(([ex, ey]) => {
      for (let k = 0; k <= rows; k++) {
        const q = k / rows;
        const x = rx + (ex - rx) * q;
        const y = ry + (ey - ry) * q;
        const d = Math.hypot(x - rx, y - ry);
        const a = Math.atan2(ry - y, x - rx);
        pos.push(x, ry - y, 0.2 * d * d - 0.05 * Math.sin(d * Math.PI) + 0.016 * Math.sin(a * 15) * d);
        uv.push(x, 1 - y);
      }
    });
    for (let i = 0; i < edge.length - 1; i++)
      for (let k = 0; k < rows; k++) {
        const a = i * (rows + 1) + k;
        idx.push(a, a + 1, a + rows + 1, a + 1, a + rows + 2, a + rows + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
const glass = (hind: boolean) =>
  mat('mwGlass' + hind, () => {
    const m = new THREE.MeshPhysicalMaterial({
      map: moonWing(hind),
      emissiveMap: moonWing(hind),
      emissive: '#ffffff',
      emissiveIntensity: 0.62,
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
    });
    addRim(m, 0.5, new THREE.Color('#b8a0ff'));
    return m;
  });
/** the strong edge of a wing, as a branch of gold with beads of light */
const spine = (hind: boolean) =>
  once('mwSpine' + hind, () => {
    const ry = hind ? 0.11 : 0.89;
    const pts = wingLine(hind, 60)
      .slice(0, hind ? 26 : 33)
      .map(([x, y]) => {
        const d = Math.hypot(x, y - ry);
        return V(x, ry - y, 0.2 * d * d - 0.05 * Math.sin(d * Math.PI) + 0.004);
      });
    return quill(pts, 0.021, (u) => 1 - 0.72 * u, 90, 8);
  });

export const moonwing: SkinBuilder = (cat, parts) => {
  /* ---- the crown of branches ---- */
  const crown = new THREE.Group();
  crown.position.set(0, -0.06, 0.02);
  cat.anchors.headTop.add(crown);
  parts.push(crown);
  const swing: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const beam = [V(0.1 * s, -0.08, 0.1), V(0.13 * s, 0.1, 0.1), V(0.25 * s, 0.3, 0.05), V(0.45 * s, 0.45, 0.0), V(0.56 * s, 0.66, 0.0), V(0.5 * s, 0.9, 0.04)];
    const line = new THREE.CatmullRomCurve3(beam);
    mesh(
      once('mwBeam' + s, () => quill(beam, 0.043, (u) => 1 - 0.72 * u, 60, 10)),
      bark(),
      crown,
    );
    // a golden vine winds around it
    mesh(
      once('mwWind' + s, () =>
        tube(
          Array.from({ length: 70 }, (_, i) => {
            const u = i / 69;
            const a = u * 30;
            const r = 0.045 * (1 - 0.7 * u) + 0.005;
            return line.getPointAt(u * 0.96).add(V(Math.cos(a) * r, Math.sin(a) * r * 0.5, Math.sin(a) * r));
          }),
          0.0075,
          200,
          5,
        ),
      ),
      vine(),
      crown,
    );
    const tines: [number, THREE.Vector3, THREE.Vector3, number][] = [
      [0.3, V(-0.05 * s, 0.13, 0.05), V(-0.02 * s, 0.27, 0.07), 0.026],
      [0.52, V(0.14 * s, 0.04, 0.03), V(0.25 * s, 0.17, 0.05), 0.026],
      [0.66, V(-0.07 * s, 0.13, 0.0), V(-0.08 * s, 0.29, 0.03), 0.023],
      [0.82, V(0.11 * s, 0.06, 0.02), V(0.17 * s, 0.2, 0.03), 0.02],
    ];
    const tips = [beam[beam.length - 1]];
    tines.forEach(([u, a, b, r], i) => {
      const p = line.getPointAt(u);
      const e = p.clone().add(b);
      mesh(
        once(`mwTine${s}${i}`, () => quill([p, p.clone().add(a), e], r, (q) => 1 - 0.66 * q, 18, 8)),
        bark(),
        crown,
      );
      tips.push(e);
    });
    tips.forEach((p, i) => mesh(ball(), i % 2 ? mint() : moon(), crown, [p.x, p.y + 0.012, p.z], [0, 0, 0], [0.026, 0.036, 0.026]));
    // flowers and leaves on the branch
    (
      [
        [0.16, 0.12, 'pink', 0],
        [0.44, 0.098, 'sky', 0.3],
        [0.62, 0.085, 'cream', -0.2],
        [0.79, 0.078, 'plum', 0.2],
      ] as const
    ).forEach(([u, r, c, t]) => {
      const p = line.getPointAt(u).add(V(0, 0, 0.045));
      for (const [a, m] of [
        [-0.9, leaf()],
        [0.9, fern()],
        [2.9, leaf()],
      ] as const)
        mesh(m, petalM(), crown, [p.x, p.y, p.z - 0.022], [0.45, 0, 0], [r * 1.55, r * 1.75, r * 1.5]).rotation.set(0.35, 0, a + t, 'ZXY');
      flower(crown, p, r, c, (o) => o.rotation.set(-0.15, (0.25 + t) * s, t));
    });
    for (const u of [0.28, 0.36, 0.55, 0.71, 0.88]) {
      const p = line.getPointAt(u);
      mesh(u > 0.5 ? leaf() : fern(), petalM(), crown, [p.x, p.y, p.z], [0, 0, 0], [0.12, 0.13, 0.12]).rotation.set(0.5, 0, (-1.2 - u) * s, 'ZXY');
    }
    // drops of light hang from the outer branches
    for (const [i, n] of [
      [2, 3],
      [4, 2],
    ] as const) {
      const g = new THREE.Group();
      g.position.copy(tips[i]);
      crown.add(g);
      for (let k = 0; k < n; k++) mesh(ball(), [vine(), lilac(), vine()][k], g, [0, -0.045 - k * 0.04, 0], [0, 0, 0], [0.0125, 0.0125, 0.0125]);
      mesh(
        once('mwDrop', () =>
          lathe(
            [
              [0.001, 0.05],
              [0.012, 0.03],
              [0.028, -0.012],
              [0.02, -0.035],
              [0.001, -0.044],
            ],
            16,
          ),
        ),
        mint(),
        g,
        [0, -0.09 - n * 0.04, 0],
      );
      pack(g);
      swing.push(g);
    }
  }
  pack(crown);
  // his own moon floats between the branches
  const luna = new THREE.Group();
  luna.position.set(0, 0.52, 0.06);
  crown.add(luna);
  mesh(
    once('mwLuna', () => {
      // the outer arc, and back along a smaller circle beside it
      const [R, b, o] = [0.2, 0.8, 0.1];
      const [x, y] = [Math.cos(b) * R, Math.sin(b) * R];
      const q = Math.hypot(x - o, y);
      const e = Math.atan2(y, x - o);
      const n = 44;
      const pts = Array.from({ length: n + 1 }, (_, i) => b + (i / n) * (TAU - 2 * b)).map((a) => new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R));
      for (let i = 1; i < n; i++) {
        const a = -e - (i / n) * (TAU - 2 * e);
        pts.push(new THREE.Vector2(o + Math.cos(a) * q, Math.sin(a) * q));
      }
      return new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.018, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.02, bevelSegments: 4 }).translate(0, 0, -0.009);
    }),
    moon(),
    luna,
    [0, 0, 0],
    [0, 0, 0.5],
  );
  mesh(
    once('mwStar', () => {
      const s = new THREE.Shape(
        Array.from({ length: 10 }, (_, i) => {
          const r = i % 2 ? 0.021 : 0.05;
          const a = (i / 10) * TAU + H;
          return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
        }),
      );
      return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.01, bevelSegments: 2 });
    }),
    mint(),
    luna,
    [0.075, 0.03, 0],
  );
  const halo = glowSprite('#ffe9a0', 0.95, 0.5);
  luna.add(halo);

  /* ---- a circlet of leaves ---- */
  const head = onHead(cat, parts);
  const low = (a: number) => 0.86 - 0.34 * (1 - Math.cos(a)) * 0.5;
  mesh(
    once('mwBand', () =>
      tube(
        Array.from({ length: 72 }, (_, i) => (i / 72) * TAU).map((a) => headYP(a, low(a) + 0.018 * Math.sin(a * 9), 0.018)),
        0.0165,
        150,
        7,
        true,
      ),
    ),
    vine(),
    head,
  );
  mesh(
    once('mwBand2', () =>
      tube(
        Array.from({ length: 72 }, (_, i) => (i / 72) * TAU).map((a) => headYP(a, low(a) - 0.018 * Math.sin(a * 9), 0.018)),
        0.011,
        150,
        6,
        true,
      ),
    ),
    bark(),
    head,
  );
  for (let i = 0; i < 26; i++) {
    const a = ((i + 0.5) / 26) * TAU;
    const small = Math.abs(Math.sin(a / 2));
    const m = mesh(i % 2 ? leaf() : fern(), petalM(), head, [0, 0, 0], [0, 0, 0], [0.17, 0.2 - 0.03 * small, 0.2]);
    faceOut(m, a, low(a) + 0.01, 0.012);
    m.rotateZ(i % 2 ? 0.42 : -0.42);
    m.rotateX(0.12);
    const b = mesh(ball(), i % 3 ? vine() : lilac(), head, [0, 0, 0], [0, 0, 0], [0.0165, 0.0165, 0.0165]);
    b.position.copy(headYP(a + 0.12, low(a + 0.12), 0.036));
  }
  // the moonstone on his forehead
  const stone = new THREE.Group();
  faceOut(stone, 0, 0.8, 0.028);
  head.add(stone);
  mesh(
    once('mwStone', () =>
      lathe(
        [
          [0.001, 0.105],
          [0.018, 0.075],
          [0.05, 0.015],
          [0.053, -0.02],
          [0.034, -0.056],
          [0.001, -0.066],
        ],
        28,
      ).scale(1, 1, 0.55),
    ),
    opal(),
    stone,
    [0, -0.015, 0.012],
  );
  mesh(
    once('mwStoneE', () =>
      tube([V(0, 0.108, 0), V(0.028, 0.066, 0), V(0.06, 0.004, 0), V(0.056, -0.04, 0), V(0, -0.078, 0), V(-0.056, -0.04, 0), V(-0.06, 0.004, 0), V(-0.028, 0.066, 0)], 0.0105, 60, 6, true),
    ),
    vine(),
    stone,
    [0, -0.015, 0.008],
  );
  for (const s of [1, -1]) {
    mesh(
      once('mwCurl' + s, () =>
        quill([V(0.055 * s, -0.01, 0), V(0.12 * s, 0.035, -0.004), V(0.17 * s, 0.005, -0.016), V(0.145 * s, -0.035, -0.01), V(0.12 * s, -0.012, -0.004)], 0.012, (u) => 1 - 0.6 * u, 34, 6),
      ),
      vine(),
      stone,
    );
    mesh(ball(), mint(), stone, [0.075 * s, -0.062, 0], [0, 0, 0], [0.0135, 0.0135, 0.0135]);
  }
  pack(stone);
  // freckles of light on his cheeks
  for (const s of [1, -1])
    for (const [y, p, r] of [
      [1.12, 0.32, 0.017],
      [1.2, 0.2, 0.02],
      [1.22, 0.06, 0.022],
      [1.17, -0.08, 0.019],
      [1.07, -0.2, 0.0155],
    ]) {
      const m = mesh(ball(), mint(), head, [0, 0, 0], [0, 0, 0], [r, r * 1.35, r * 0.4]);
      faceOut(m, y * s, p, 0.004);
    }
  pack(head);
  // a leaf and a flower at each ear
  for (const [a, s] of [
    [cat.anchors.earL, 1],
    [cat.anchors.earR, -1],
  ] as const) {
    const g = group(a, parts, [0.13 * s, 0.0, 0.12]);
    for (const t of [-1.5, -0.6]) mesh(leaf(), petalM(), g, [0, 0, 0], [0, 0, 0], [0.15, 0.17, 0.15]).rotation.set(0.4, 0, t * s, 'ZXY');
    flower(g, V(0, 0, 0.02), 0.095, s > 0 ? 'cream' : 'pink', (o) => o.rotation.set(0, 0.3 * s, 0));
    pack(g);
  }

  /* ---- a ruff of leaves ---- */
  const ruff = group(cat.anchors.neck, parts, [0, -0.02, 0]);
  (
    [
      [18, 0.38, 0.5, 2.15, FERN, 'RuffA'],
      [18, 0.32, 0.48, 1.78, LEAF, 'RuffB'],
      [22, 0.2, 0.47, 1.42, PINK, 'RuffC'],
    ] as const
  ).forEach(([n, l, r, open, c, key], k) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + k * 0.5) / n) * TAU;
      const m = mesh(petal(key, 0.24, 0.6, c as RGB, 0.75), petalM(), ruff, [Math.sin(a) * r * 0.86, 0.01 + k * 0.022, Math.cos(a) * r * 0.86], [0, 0, 0], [l * 1.05, l, l]);
      m.rotation.set(open, a, 0, 'YXZ');
    }
  });
  mesh(
    once('mwRuffR', () => new THREE.TorusGeometry(0.43, 0.024, 8, 60).rotateX(H)),
    vine(),
    ruff,
    [0, 0.055, 0],
  );
  for (let i = 0; i < 30; i++) mesh(ball(), i % 2 ? pollen() : lilac(), ruff, [Math.sin((i / 30) * TAU) * 0.45, 0.074, Math.cos((i / 30) * TAU) * 0.45], [0, 0, 0], [0.0165, 0.0165, 0.0165]);
  pack(ruff);
  // a great flower on his chest, with a moon drop
  const heart = group(cat.anchors.neck, parts, [0, -0.13, 0.63], [-0.12, 0, 0]);
  for (const a of [-2.2, 2.2, -1.25, 1.25, Math.PI]) mesh(Math.abs(a) > 2 ? leaf() : fern(), petalM(), heart, [0, 0, -0.03], [0, 0, 0], [0.22, 0.23, 0.2]).rotation.set(0.25, 0, a, 'ZXY');
  flower(heart, V(0, 0, 0), 0.155, 'cream', () => undefined);
  mesh(
    once('mwPend', () =>
      lathe(
        [
          [0.001, 0.075],
          [0.014, 0.05],
          [0.04, -0.01],
          [0.032, -0.045],
          [0.001, -0.058],
        ],
        22,
      ),
    ),
    opal(),
    heart,
    [0, -0.215, 0.05],
  );
  mesh(ball(), vine(), heart, [0, -0.135, 0.05], [0, 0, 0], [0.018, 0.018, 0.018]);
  pack(heart);

  /* ---- bodice and skirt ---- */
  const under = bodyShell(cat, scales(), 0.03, 0.99);
  under.geometry = once('mwBodice', () => uvs(under.geometry.clone(), 3, 1.6));
  parts.push(under);
  const body = group(cat.anchors.body, parts);
  // vines climb over it
  for (let k = 0; k < 6; k++) {
    const a0 = (k / 6) * TAU + 0.3;
    mesh(
      once('mwClimb' + k, () =>
        quill(
          Array.from({ length: 16 }, (_, i) => onBody(a0 + Math.sin(i * 0.75 + k) * 0.17 + i * 0.035, 0.42 + i * 0.035, 0.045)),
          0.0135,
          (u) => 1 - 0.6 * u,
          60,
          6,
        ),
      ),
      vine(),
      body,
    );
    for (const i of [3, 7, 11, 14]) {
      const p = onBody(a0 + Math.sin(i * 0.75 + k) * 0.17 + i * 0.035, 0.42 + i * 0.035, 0.052);
      const m = mesh(i % 2 ? leaf() : fern(), petalM(), body, [p.x, p.y, p.z], [0, 0, 0], [0.1, 0.11, 0.1]);
      m.rotation.set(0.25, Math.atan2(p.x, p.z), i % 4 > 2 ? 1 : -1, 'YXZ');
    }
  }
  // the skirt: four rows of petals, the longest below
  (
    [
      [24, 0.13, 0.32, 0.29, PLUM, 'SkA', 2.52],
      [22, 0.25, 0.33, 0.29, SKY, 'SkB', 2.5],
      [20, 0.35, 0.32, 0.28, PINK, 'SkC', 2.44],
      [20, 0.43, 0.25, 0.25, LEAF, 'SkD', 2.32],
    ] as const
  ).forEach(([n, y, l, w, c, key, open], k) => {
    for (let i = 0; i < n; i++) {
      let a = ((i + (k % 2) * 0.5) / n) * TAU;
      if (a > Math.PI) a -= TAU;
      if (Math.abs(a) < 0.42) continue;
      const m = mesh(
        petal(key, w, -0.75, c as RGB, 0.55, 0.05),
        petalM(),
        body,
        [Math.sin(a) * (bodyR(y + 0.1) + 0.02 + k * 0.012), y + 0.1, Math.cos(a) * (bodyR(y + 0.1) + 0.02 + k * 0.012)],
        [0, 0, 0],
        [l, l, l],
      );
      m.rotation.set(open, a, 0, 'YXZ');
    }
  });
  mesh(
    once('mwBelt', () => {
      const g = lathe(
        [
          [0.665, 0.5],
          [0.69, 0.515],
          [0.69, 0.545],
          [0.655, 0.56],
        ],
        72,
      );
      return g;
    }),
    vine(),
    body,
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 1],
  );
  for (let i = 0; i < 28; i++) {
    const a = ((i + 0.5) / 28) * TAU;
    mesh(ball(), i % 2 ? opal() : lilac(), body, [Math.sin(a) * 0.695, 0.53, Math.cos(a) * 0.695], [0, 0, 0], [0.021, 0.021, 0.021]);
  }
  pack(body);
  // flowers for shoulders
  for (const s of [1, -1]) {
    const g = group(cat.anchors.body, parts, [0.45 * s, 0.84, 0.12]);
    g.rotation.set(0, 0.55 * s, -0.5 * s);
    for (let i = 0; i < 9; i++) mesh(petal('ShA', 0.3, 0.9, PLUM, 0.55, 0.03), petalM(), g, [0, 0, 0], [0, 0, 0], [0.27, 0.27, 0.27]).rotation.set(1.62, (i / 9) * TAU, 0, 'YXZ');
    for (let i = 0; i < 7; i++) mesh(petal('ShB', 0.3, 0.8, PINK, 0.55, 0.03), petalM(), g, [0, 0.02, 0], [0, 0, 0], [0.2, 0.2, 0.2]).rotation.set(1.15, ((i + 0.5) / 7) * TAU, 0, 'YXZ');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      mesh(
        once('mwStamen', () => quill([V(0, 0, 0), V(0.012, 0.05, 0), V(0.035, 0.095, 0)], 0.006, () => 1, 8, 5)),
        vine(),
        g,
        [0, 0.02, 0],
        [0, a, 0],
      );
      mesh(ball(), pollen(), g, [Math.cos(a) * 0.036, 0.118, -Math.sin(a) * 0.036], [0, 0, 0], [0.013, 0.013, 0.013]);
    }
    pack(g);
  }

  /* ---- a train of violet leaves ---- */
  const back = group(cat.anchors.neck, parts, [0, 0, -0.03]);
  const d = drape({
    arc: 2.7,
    path: [
      [0.44, -0.05],
      [0.6, -0.22],
      [0.78, -0.5],
      [0.94, -0.74],
      [1.12, -0.88],
      [1.34, -0.905],
    ],
    folds: 7,
    amp: 0.06,
    dag: 9,
  });
  const train = once('mwTrain', () => uvs(d.geo, 3.2, 1.9));
  mesh(train, mantle(), back);
  mesh(
    once('mwTrainE', () => tube(d.hem, 0.0135, 260, 6)),
    vine(),
    back,
  );
  mesh(
    once('mwTrainL', () => tube(d.left, 0.0135, 60, 6)),
    vine(),
    back,
  );
  mesh(
    once('mwTrainR', () => tube(d.right, 0.0135, 60, 6)),
    vine(),
    back,
  );
  for (let i = 0; i < 9; i++) {
    const p = d.hem[Math.round(((i + 0.5) / 9) * (d.hem.length - 1))];
    flower(
      back,
      p
        .clone()
        .multiplyScalar(0.985)
        .setY(p.y + 0.035),
      0.078,
      (['pink', 'sky', 'cream', 'plum'] as const)[i % 4],
      (o) => o.rotation.set(-1.05, Math.atan2(p.x, p.z), 0, 'YXZ'),
    );
  }
  pack(back);

  /* ---- the wings ---- */
  const wings = group(cat.root, parts, [0, 1.16, -0.56]);
  const pairs = ([1, -1] as const).map((s) => {
    const side = new THREE.Group();
    side.scale.x = s;
    wings.add(side);
    const [f, h] = [new THREE.Group(), new THREE.Group()];
    f.position.set(0.06, 0.05, -0.02);
    h.position.set(0.05, -0.02, -0.07);
    f.scale.setScalar(1.52);
    h.scale.setScalar(1.12);
    f.rotation.z = -0.1;
    h.rotation.z = -0.02;
    side.add(f, h);
    for (const [g, hind] of [
      [f, false],
      [h, true],
    ] as const) {
      const w = mesh(wingGeo(hind), glass(hind), g);
      w.receiveShadow = false;
      mesh(spine(hind), vine(), g);
      const line = wingLine(hind, 60).slice(4, hind ? 26 : 33);
      const ry = hind ? 0.11 : 0.89;
      line.forEach(([x, y], i) => {
        if (i % 4) return;
        const e = Math.hypot(x, y - ry);
        mesh(ball(), i % 8 ? mint() : moon(), g, [x, ry - y, 0.2 * e * e - 0.05 * Math.sin(e * Math.PI) + 0.018], [0, 0, 0], [0.0125, 0.0125, 0.0125]);
      });
      pack(g);
    }
    return { f, h, s };
  });
  // where they meet: a knot of branches with a stone
  for (let i = 0; i < 3; i++)
    mesh(
      once('mwKnot' + i, () => new THREE.TorusGeometry(0.1 - i * 0.016, 0.022, 7, 30).rotateX(0.5 * i).rotateY(0.6 * i)),
      i % 2 ? vine() : bark(),
      wings,
      [0, 0.02, -0.09],
    );
  mesh(ball(), opal(), wings, [0, 0.02, -0.11], [0, 0, 0], [0.064, 0.064, 0.05]);
  pack(wings);
  const shine = glowSprite('#9f8aff', 3.1, 0.3);
  shine.position.set(0, 0.35, -0.55);
  wings.add(shine);

  /* ---- legs and tail ---- */
  frontLegs(cat, parts, (g, side) => {
    mesh(
      once('mwSleeve', () =>
        uvs(
          cuff('mwSleeve0', [
            [0.12, 0.03],
            [0.166, -0.07],
            [0.168, -0.24],
            [0.152, -0.4],
            [0.145, -0.5],
          ]).clone(),
          1,
          1.15,
        ),
      ),
      dusk(),
      g,
    );
    const spiral = (u: number, r = 0) => {
      const y = -0.06 - 0.44 * u;
      const a = side * u * 11;
      return V(Math.sin(a) * (0.174 - 0.022 * u + r), y, Math.cos(a) * (0.174 - 0.022 * u + r));
    };
    mesh(
      once('mwTwine' + side, () =>
        tube(
          Array.from({ length: 40 }, (_, i) => spiral(i / 39)),
          0.0125,
          120,
          6,
        ),
      ),
      vine(),
      g,
    );
    for (const u of [0.14, 0.27, 0.4, 0.53, 0.68, 0.82]) {
      const p = spiral(u, 0.004);
      mesh(u % 0.4 < 0.2 ? leaf() : fern(), petalM(), g, [p.x, p.y, p.z], [0, 0, 0], [0.095, 0.1, 0.095]).rotation.set(0.5, Math.atan2(p.x, p.z), 0.8 * side, 'YXZ');
    }
    for (const [u, c, r] of [
      [0.02, 'cream', 0.058],
      [0.565, 'pink', 0.066],
    ] as const) {
      const p = spiral(u, 0.02);
      flower(g, p, r, c, (o) => (o.rotation.y = Math.atan2(p.x, p.z)));
    }
    // a bellflower over his paw
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      mesh(petal('Bell', 0.34, -0.6, SKY, 0.5, 0.03), petalM(), g, [Math.sin(a) * 0.142, -0.46, Math.cos(a) * 0.142], [0, 0, 0], [0.185, 0.185, 0.185]).rotation.set(2.6, a, 0, 'YXZ');
    }
    for (let i = 0; i < 9; i++) {
      const a = ((i + 0.5) / 9) * TAU;
      mesh(leaf(), petalM(), g, [Math.sin(a) * 0.15, -0.455, Math.cos(a) * 0.15], [0, 0, 0], [0.095, 0.105, 0.095]).rotation.set(2.75, a, 0, 'YXZ');
    }
    mesh(
      once('mwWrist', () => new THREE.TorusGeometry(0.158, 0.0145, 7, 34).rotateX(H)),
      vine(),
      g,
      [0, -0.452, 0],
    );
  });
  hindParts(cat, parts, dusk(), scales());
  const tip = group(cat.anchors.tailTip, parts);
  for (let i = 0; i < 6; i++) mesh(petal('Tail', 0.34, 0.7, PINK, 0.5, 0.03), petalM(), tip, [0, 0.02, 0], [0, 0, 0], [0.2, 0.21, 0.2]).rotation.set(0.75, (i / 6) * TAU, 0, 'YXZ');
  for (let i = 0; i < 6; i++) mesh(leaf(), petalM(), tip, [0, 0, 0], [0, 0, 0], [0.13, 0.14, 0.13]).rotation.set(1.3, ((i + 0.5) / 6) * TAU, 0, 'YXZ');
  mesh(ball(), moon(), tip, [0, 0.1, 0], [0, 0, 0], [0.055, 0.065, 0.055]);
  pack(tip);
  const lamp = glowSprite('#ffe08a', 0.55, 0.6);
  lamp.position.y = 0.1;
  tip.add(lamp);

  /* ---- the ring of toadstools ---- */
  const ring = group(cat.root, parts);
  const r = dice(23);
  const caps = [mint(), lilac(), mat('mwRose', () => lit('#ff8fd8', 0.75)), mat('mwBlue', () => lit('#6ab8ff', 0.85))];
  for (let i = 0; i < 17; i++) {
    const a = 0.62 + (i / 16) * (TAU - 1.24);
    const q = 1.24 + r() * 0.16;
    const big = i % 3 === 0 ? 1.45 : 0.85;
    toadstool(ring, Math.sin(a) * q, Math.cos(a) * q, (0.11 + r() * 0.05) * big, (0.052 + r() * 0.018) * big, caps[i % 4], 0, (r() - 0.5) * 0.3);
  }
  for (let i = 0; i < 74; i++) {
    const a = 0.45 + r() * (TAU - 0.9);
    const q = 1.16 + r() * 0.32;
    const h = 0.09 + r() * 0.11;
    mesh(i % 2 ? petal('BlA', 0.075, 0.8, LEAF, 0.9, 0, 2, 4) : petal('BlB', 0.075, 0.6, FERN, 0.9, 0, 2, 4), petalM(), ring, [Math.sin(a) * q, 0, Math.cos(a) * q], [0, 0, 0], [h, h, h]).rotation.set(
      (r() - 0.5) * 0.5,
      r() * TAU,
      (r() - 0.5) * 0.5,
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = 0.55 + (i / 8) * (TAU - 1.1) + 0.14;
    const q = 1.3 - (i % 2) * 0.12;
    flower(ring, V(Math.sin(a) * q, 0.05, Math.cos(a) * q), 0.075, (['pink', 'cream', 'sky', 'plum'] as const)[i % 4], (o) => o.rotation.set(-0.95, a, 0, 'YXZ'));
  }
  pack(ring);
  const floor = floorLight(cat, parts, fairyRing(), '#ffffff', 3.1);

  /* ---- butterflies ---- */
  const flock = [0, 1, 2, 3].map((i) => {
    const g = group(cat.root, parts);
    const w = ([1, -1] as const).map((s) => {
      const q = new THREE.Group();
      q.scale.set(s, 1, 1);
      g.add(q);
      mesh(wingGeo(false, 26, 3), glass(false), q, [0.004, 0, 0], [-H, 0, 0], [0.13, 0.13, 0.13]);
      mesh(wingGeo(true, 26, 3), glass(true), q, [0.004, 0, 0], [-H, 0, 0], [0.1, 0.1, 0.1]);
      return q;
    });
    mesh(ball(), moon(), g, [0, 0.004, 0], [0, 0, 0], [0.0085, 0.0085, 0.042]);
    return { g, w, a: i * 1.7, r: 1.02 + (i % 2) * 0.22, y: 0.62 + i * 0.34, v: 0.42 + i * 0.05 };
  });

  /* ---- petals and fireflies ---- */
  const fall = drift(cat.root, parts, {
    map: petalDot(),
    colors: ['#ffd0f6', '#c9b0ff', '#fff4c8'],
    n: 20,
    inner: 0.55,
    radius: 1.4,
    height: 2.6,
    size: 0.06,
    speed: -0.1,
    swirl: 0.35,
    sway: 0.09,
    spin: 0.7,
    flip: true,
  });
  const leaves = drift(cat.root, parts, {
    map: leafDot(),
    colors: ['#c8ff8a', '#6fe8b0', '#8fd8ff'],
    n: 14,
    inner: 0.7,
    radius: 1.45,
    height: 2.5,
    size: 0.062,
    speed: -0.13,
    swirl: 0.3,
    sway: 0.1,
    spin: 0.9,
    flip: true,
  });
  const flies = embers(cat.root, parts, { color: '#8dff6a', hot: '#fffbd0', n: 34, radius: 1.35, height: 2.3, size: 0.045, speed: 0.11, swirl: 0.55 });

  return (t) => {
    // the wings stay upright, also when he walks or sleeps
    const n = cat.head.position;
    wings.position.set(n.x * 0.5, Math.max(0.72, n.y + 0.06), n.z - 0.68);
    // slow, great beats, and the hind wings follow a little later
    const beat = (q: number) => Math.sin(q * 1.35) * 0.24 + Math.max(0, Math.sin(q * 0.45)) ** 8 * Math.sin(q * 8) * 0.2;
    for (const { f, h, s } of pairs) {
      f.rotation.y = 0.3 + beat(t) * 1;
      h.rotation.y = 0.24 + beat(t - 0.28) * 0.9;
      f.rotation.z = -0.1 + Math.sin(t * 1.35 + 0.5) * 0.03;
      h.rotation.x = Math.sin(t * 1.1 + s) * 0.02;
    }
    luna.position.y = 0.52 + Math.sin(t * 1.2) * 0.028;
    luna.rotation.y = Math.sin(t * 0.7) * 0.5;
    halo.material.opacity = 0.46 + Math.sin(t * 2) * 0.12;
    lamp.material.opacity = 0.55 + Math.sin(t * 2.6) * 0.18;
    shine.material.opacity = 0.27 + Math.sin(t * 1.35) * 0.07;
    swing.forEach((g, i) => (g.rotation.z = Math.sin(t * 1.9 + i * 1.4) * 0.16));
    floor.rotation.z = t * 0.05;
    for (const b of flock) {
      // around him, but never in front of his face
      const w = t * b.v * 0.55 + b.a;
      const a = Math.PI + Math.sin(w) * 2.3;
      b.g.position.set(Math.sin(a) * b.r, b.y + Math.sin(t * 1.7 + b.a * 3) * 0.12, Math.cos(a) * b.r);
      b.g.rotation.set(-0.35, a + (Math.cos(w) > 0 ? H : -H), Math.sin(t * 1.7 + b.a) * 0.15);
      const k = 0.35 + Math.sin(t * 13 + b.a * 4) * 0.75;
      b.w[0].rotation.z = k;
      b.w[1].rotation.z = -k;
    }
    fall(t);
    leaves(t);
    flies(t);
  };
};
