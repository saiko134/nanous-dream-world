/** Two outfits that were once in the shop, made all over again for the second painting: the little king and the keeper of the stars. */
import * as THREE from 'three';
import type { SkinId } from '../../config/cosmetics';
import { H, V, bodyR, centred, cuff, cutout, dice, drift, floorLight, frontLegs, furGeo, furMat, group, hindParts, lathe, mat, onBody, uvs, type SkinBuilder } from '../dress';
import { beadGeo, bodyShell, drape, embers, faceOut, glowSprite, gold, headYP, lit, mesh, onHead, once, pack, pawCrest, tube } from '../parts';
import { drawStar, galaxyTexture, make } from '../textures';
import { starDot } from './fabrics';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const ball = beadGeo;
const pearl = () => mat('plPearl', () => new THREE.MeshPhysicalMaterial({ color: '#fff8ef', roughness: 0.18, clearcoat: 1, iridescence: 0.8, iridescenceIOR: 1.3 }));
const stone = (c: string) =>
  mat('plStone' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, emissive: c, emissiveIntensity: 0.3, envMapIntensity: 1.6 }));
const ringAt = (R: number, y: number, n = 40, squash = 1) => Array.from({ length: n }, (_, i) => (i / n) * TAU).map((a) => V(Math.sin(a) * R, y, Math.cos(a) * R * squash));
const belt = (key: string, y: number, r: number, off: number) =>
  once(key, () =>
    tube(
      Array.from({ length: 48 }, (_, i) => onBody((i / 48) * TAU, y, off)),
      r,
      150,
      9,
      true,
    ),
  );
const hoop = (key: string, R: number, r: number, seg = 40) => once(key, () => new THREE.TorusGeometry(R, r, 9, seg).rotateX(H));
const smooth = (prof: [number, number][], n = 26) => new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [Math.max(0.0005, p.x), p.y] as [number, number]);

/* ================================================================== */
/* The little king                                                      */
/* ================================================================== */

/** a flourish of gold thread: four curls around a heart */
function flourish(g: G, x: number, y: number, k: number) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineCap = 'round';
  g.lineWidth = 5;
  for (const [sx, sy] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    g.save();
    g.scale(sx, sy);
    g.beginPath();
    g.moveTo(0, 34);
    g.bezierCurveTo(10, 18, 34, 26, 32, 8);
    g.bezierCurveTo(30, -4, 14, 0, 19, 10);
    g.stroke();
    g.beginPath();
    g.ellipse(9, 46, 4, 10, -0.5, 0, TAU);
    g.fill();
    g.restore();
  }
  g.beginPath();
  g.moveTo(0, 11);
  g.bezierCurveTo(-18, -3, -9, -17, 0, -7);
  g.bezierCurveTo(9, -17, 18, -3, 0, 11);
  g.fill();
  g.restore();
}
const threads = (g: G, s: number, seed: number) => {
  const r = dice(seed);
  for (let i = 0; i < 8000; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(40,0,20,.06)';
    g.fillRect(r() * s, r() * s, 1 + r() * 5, 1.5);
  }
};
const brocade = () =>
  make('plBrocade', 1024, (g, s) => {
    g.fillStyle = '#fff0d2';
    g.fillRect(0, 0, s, s);
    threads(g, s, 4);
    g.strokeStyle = g.fillStyle = '#d79a35';
    for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) flourish(g, (x + (y % 2 ? 0.75 : 0.25)) * (s / 12), (y + 0.5) * (s / 9), 0.62);
  });
const kingsCloth = () =>
  make('plRobe', 1024, (g, s) => {
    const d = g.createLinearGradient(0, 0, 0, s);
    d.addColorStop(0, '#6a0c24');
    d.addColorStop(0.55, '#a5183a');
    d.addColorStop(1, '#c42a4c');
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    threads(g, s, 6);
    g.strokeStyle = g.fillStyle = '#ffcf62';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 11; x++) flourish(g, (x + (y % 2 ? 0.75 : 0.25)) * (s / 11), s * (0.2 + y * 0.155), 0.72 + y * 0.06);
    // the border: a braid between two lines
    g.lineWidth = 8;
    for (const y of [0.83, 0.945]) {
      g.beginPath();
      g.moveTo(0, s * y);
      g.lineTo(s, s * y);
      g.stroke();
    }
    for (const k of [0, 1]) {
      g.beginPath();
      for (let x = 0; x <= s; x += 6) g.lineTo(x, s * 0.888 + Math.sin(x * 0.0491 + k * Math.PI) * 30);
      g.stroke();
    }
  });
const spotted = () =>
  make('plErmine', 512, (g, s) => {
    g.fillStyle = '#fffaf2';
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#241a2c';
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++)
        for (const [dx, r] of [
          [-8, -0.35],
          [0, 0],
          [8, 0.35],
        ]) {
          g.save();
          g.translate((x + (y % 2 ? 0.75 : 0.25)) * (s / 4) + dx, (y + 0.4) * (s / 4));
          g.rotate(r);
          g.beginPath();
          g.ellipse(0, 14, 4.4, 18, 0, 0, TAU);
          g.fill();
          g.restore();
        }
  });

const royal: SkinBuilder = (cat, parts) => {
  const velvet = mat(
    'plVelvet',
    () => new THREE.MeshPhysicalMaterial({ color: '#a5183a', roughness: 0.75, sheen: 1, sheenColor: new THREE.Color('#ff9aae'), sheenRoughness: 0.4, side: THREE.DoubleSide }),
  );
  const coat = mat('plCoat', () => new THREE.MeshPhysicalMaterial({ map: centred('plCoat', brocade), roughness: 0.55, sheen: 0.8, sheenColor: new THREE.Color('#fff3d0'), side: THREE.DoubleSide }));
  const fur = furMat('plFur', '#fffaf2');
  const ruby = stone('#e0204a');
  const sapphire = stone('#2f6bff');
  const emerald = stone('#18a86a');

  /* ---- coat of brocade, with a sash and a row of ruby buttons ---- */
  parts.push(bodyShell(cat, coat, 0.03, 0.98));
  hindParts(cat, parts, velvet, gold());
  const body = group(cat.anchors.body, parts);
  mesh(belt('plSash', 0.36, 0.062, 0.02), velvet, body);
  for (const y of [0.3, 0.42]) mesh(belt('plSashE' + y, y, 0.014, 0.062), gold(), body);
  mesh(belt('plHem', 0.03, 0.036, 0.034), gold(), body);
  for (const y of [0.52, 0.64, 0.76]) {
    const p = onBody(0, y, 0.05);
    mesh(
      once('plBtn', () =>
        lathe(
          [
            [0.001, 0.016],
            [0.04, 0.014],
            [0.046, 0],
            [0.001, 0],
          ],
          26,
        ).rotateX(H),
      ),
      gold(),
      body,
      [p.x, p.y, p.z],
      [-0.2, 0, 0],
    );
    mesh(ball(), ruby, body, [p.x, p.y, p.z + 0.02], [0, 0, 0], [0.026, 0.026, 0.016]);
  }
  pack(body);
  const buckle = group(cat.anchors.body, parts, [0, 0.36, bodyR(0.36) + 0.085], [-0.04, 0, 0]);
  mesh(
    once('plBuckle', () => new THREE.TorusGeometry(0.1, 0.022, 10, 36)),
    gold(),
    buckle,
  );
  mesh(ball(), gold(), buckle, [0, 0, -0.012], [0, 0, 0], [0.098, 0.098, 0.02]);
  pawCrest(buckle, ruby, 0.12, 0.012);
  pack(buckle);

  /* ---- the robe, lined with fur ---- */
  const robe = group(cat.anchors.neck, parts, [0, -0.01, -0.03]);
  const d = drape({
    arc: 3.9,
    path: [
      [0.4, 0.0],
      [0.6, -0.14],
      [0.8, -0.42],
      [0.95, -0.7],
      [1.16, -0.86],
      [1.46, -0.905],
    ],
    folds: 8,
    amp: 0.085,
  });
  mesh(
    d.geo,
    mat(
      'plRobeM',
      () => new THREE.MeshPhysicalMaterial({ map: kingsCloth(), vertexColors: true, roughness: 0.68, sheen: 1, sheenColor: new THREE.Color('#ff8fa6'), sheenRoughness: 0.4, side: THREE.DoubleSide }),
    ),
    robe,
  );
  mesh(furGeo(d.hem, 0.066, { n: 720, len: 0.05, flat: 0.75, seed: 3 }), fur, robe);
  for (const [k, e] of [d.left, d.right].entries()) mesh(furGeo(e, 0.056, { n: 240, len: 0.045, seed: 9 + k }), fur, robe);
  const spots = mat('plSpot', () => new THREE.MeshStandardMaterial({ color: '#241a2c', roughness: 0.7 }));
  d.hem.forEach((p, i) => i % 5 === 2 && mesh(ball(), spots, robe, [p.x * 1.035, p.y + 0.06, p.z * 1.035], [0, 0, 0], [0.017, 0.034, 0.017]));
  pack(robe);
  const cape = group(cat.anchors.neck, parts, [0, -0.02, 0], [0.12, 0, 0]);
  mesh(
    once('plTippet', () =>
      uvs(
        lathe(
          smooth([
            [0.66, -0.25],
            [0.63, -0.17],
            [0.52, -0.05],
            [0.41, 0.03],
            [0.36, 0.07],
          ]),
          64,
        ),
        7,
        1.3,
      ),
    ),
    mat('plTippetM', () => {
      const t = spotted();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.6, side: THREE.DoubleSide });
    }),
    cape,
  );
  mesh(
    once('plTippetE', () => furGeo(ringAt(0.662, -0.255), 0.04, { n: 480, len: 0.05, closed: true, seed: 12 })),
    fur,
    cape,
  );
  // the chain of office: golden links with stones, and a medal with his paw
  const stones = [ruby, sapphire, emerald];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    const R = 0.575;
    const y = -0.085 - 0.04 * Math.max(0, Math.cos(a));
    const p: [number, number, number] = [Math.sin(a) * R, y, Math.cos(a) * R];
    if (i % 2)
      mesh(
        once('plLink', () => new THREE.TorusGeometry(0.044, 0.013, 8, 22).scale(1.3, 1, 1)),
        gold(),
        cape,
        p,
        [-0.75, a, 0],
      ).rotation.order = 'YXZ';
    else if (i) {
      mesh(ball(), gold(), cape, p, [0, a, 0], [0.05, 0.05, 0.03]);
      mesh(ball(), stones[(i / 2) % 3], cape, [p[0] * 1.04, y + 0.016, p[2] * 1.04], [0, a, 0], [0.032, 0.032, 0.024]);
    }
  }
  pack(cape);
  const medal = group(cat.anchors.neck, parts, [0, -0.215, 0.685], [-0.14, 0, 0]);
  for (let i = 0; i < 16; i++)
    mesh(
      once('plRay', () => new THREE.ConeGeometry(0.025, 0.09, 4).translate(0, 0.125, 0)),
      gold(),
      medal,
      [0, 0, 0],
      [0, 0, (i / 16) * TAU],
      [1, i % 2 ? 0.86 : 1.06, 0.5],
    );
  mesh(
    once('plMedal', () =>
      lathe(
        [
          [0.001, 0.03],
          [0.09, 0.024],
          [0.112, 0.008],
          [0.112, -0.012],
          [0.001, -0.012],
        ],
        40,
      ).rotateX(H),
    ),
    gold(),
    medal,
  );
  mesh(
    once('plMedalR', () => new THREE.TorusGeometry(0.098, 0.011, 8, 40)),
    pearl(),
    medal,
    [0, 0, 0.024],
  );
  pawCrest(medal, ruby, 0.13, 0.034);
  pack(medal);

  /* ---- sleeves with fur and white gloves with a ring ---- */
  frontLegs(cat, parts, (g, side) => {
    mesh(
      cuff('plSleeve', [
        [0.12, 0.03],
        [0.15, -0.08],
        [0.158, -0.26],
        [0.17, -0.41],
      ]),
      velvet,
      g,
    );
    mesh(
      once('plSleeveF', () => furGeo(ringAt(0.158, 0, 24), 0.048, { n: 170, len: 0.045, closed: true, seed: 4 })),
      fur,
      g,
      [0, -0.41, 0],
    );
    mesh(hoop('plSleeveG', 0.16, 0.014), gold(), g, [0, -0.33, 0]);
    mesh(
      cuff('plGlove', [
        [0.13, -0.44],
        [0.134, -0.6],
        [0.138, -0.68],
      ]),
      mat('plGloveM', () => new THREE.MeshPhysicalMaterial({ color: '#fffaf4', roughness: 0.45, sheen: 1 })),
      g,
    );
    mesh(
      ball(),
      mat('plGloveM', () => new THREE.MeshPhysicalMaterial()),
      g,
      [0, -0.715, 0.05],
      [0, 0, 0],
      [0.142, 0.104, 0.16],
    );
    mesh(ball(), side > 0 ? ruby : emerald, g, [0, -0.64, 0.17], [0, 0, 0], [0.034, 0.028, 0.02]);
    mesh(ball(), gold(), g, [0, -0.64, 0.16], [0, 0, 0], [0.044, 0.038, 0.016]);
  });

  /* ---- the crown ---- */
  const crown = group(cat.anchors.headTop, parts, [0.03, -0.13, 0.0], [-0.1, 0, -0.07], 1.12);
  mesh(
    once('plCrownF', () => furGeo(ringAt(0.41, 0.0, 36), 0.05, { n: 480, len: 0.035, closed: true, seed: 15 })),
    fur,
    crown,
  );
  mesh(
    once('plCrownB', () =>
      lathe(
        [
          [0.39, 0.02],
          [0.415, 0.03],
          [0.43, 0.05],
          [0.415, 0.068],
          [0.42, 0.15],
          [0.436, 0.166],
          [0.418, 0.184],
          [0.39, 0.18],
        ],
        64,
      ),
    ),
    gold(),
    crown,
  );
  mesh(
    once('plCrownV', () =>
      lathe(
        smooth([
          [0.38, 0.1],
          [0.42, 0.24],
          [0.36, 0.38],
          [0.18, 0.44],
          [0.001, 0.4],
        ]),
        48,
      ),
    ),
    velvet,
    crown,
  );
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    if (i % 3 === 0)
      mesh(
        once('plLozenge', () => new THREE.OctahedronGeometry(1, 0)),
        stones[(i / 3) % 3],
        crown,
        [Math.sin(a) * 0.424, 0.109, Math.cos(a) * 0.424],
        [0, a, 0],
        [0.036, 0.044, 0.022],
      );
    else mesh(ball(), pearl(), crown, [Math.sin(a) * 0.424, 0.109, Math.cos(a) * 0.424], [0, 0, 0], [0.017, 0.017, 0.017]);
  }
  // eight tall points: a lily, a ball, a lily…
  const lily = () =>
    once('plLily', () => {
      const s = new THREE.Shape();
      s.moveTo(-0.05, 0);
      s.bezierCurveTo(-0.045, 0.05, -0.12, 0.05, -0.125, 0.11);
      s.bezierCurveTo(-0.13, 0.165, -0.065, 0.16, -0.055, 0.115);
      s.bezierCurveTo(-0.06, 0.18, -0.03, 0.22, 0, 0.27);
      s.bezierCurveTo(0.03, 0.22, 0.06, 0.18, 0.055, 0.115);
      s.bezierCurveTo(0.065, 0.16, 0.13, 0.165, 0.125, 0.11);
      s.bezierCurveTo(0.12, 0.05, 0.045, 0.05, 0.05, 0);
      s.closePath();
      return cutout(s, 0.014, 0.012, 8, 2);
    });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const leaf = group(crown, parts, [Math.sin(a) * 0.416, 0.17, Math.cos(a) * 0.416], [0.12, a, 0]);
    leaf.rotation.order = 'YXZ';
    if (i % 2) {
      mesh(
        once('plPoint', () =>
          lathe(
            [
              [0.034, 0],
              [0.012, 0.1],
              [0.022, 0.115],
              [0.012, 0.13],
              [0.001, 0.13],
            ],
            14,
          ),
        ),
        gold(),
        leaf,
      );
      mesh(ball(), pearl(), leaf, [0, 0.16, 0], [0, 0, 0], [0.036, 0.036, 0.036]);
    } else {
      mesh(lily(), gold(), leaf, [0, 0, -0.01]);
      mesh(ball(), stones[(i / 2) % 3], leaf, [0, 0.085, 0.018], [0, 0, 0], [0.022, 0.03, 0.014]);
    }
    pack(leaf);
  }
  // two arches, and the globe with a little paw on top
  for (const r of [0, H]) {
    const arch = Array.from({ length: 25 }, (_, i) => {
      const u = (i / 24) * 2 - 1;
      return V(0.41 * u * (1 + 0.08 * (1 - u * u)), 0.2 + 0.36 * (1 - Math.abs(u) ** 2.6) - 0.04 * Math.exp(-u * u * 40), 0).applyAxisAngle(V(0, 1, 0), r + 0.39);
    });
    mesh(
      once('plArch' + r, () => tube(arch, 0.02, 70, 8)),
      gold(),
      crown,
    );
    arch.forEach((p, i) => i > 3 && i < 21 && i % 2 && mesh(ball(), pearl(), crown, [p.x * 1.02, p.y + 0.022, p.z * 1.02], [0, 0, 0], [0.018, 0.018, 0.018]));
  }
  mesh(ball(), gold(), crown, [0, 0.575, 0], [0, 0, 0], [0.066, 0.066, 0.066]);
  mesh(hoop('plGlobe', 0.067, 0.008), ruby, crown, [0, 0.575, 0]);
  pack(crown);
  const top = group(crown, parts, [0, 0.7, 0]);
  pawCrest(top, gold(), 0.15, 0);
  pack(top);

  /* ---- his throne comes along ---- */
  const throne = group(cat.root, parts, [0, 0, -1.12], [-0.06, 0, 0]);
  const outline = (w: number, h: number, r: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w, 0.1);
    s.lineTo(-w * 1.02, h - r);
    s.bezierCurveTo(-w * 1.04, h - r * 0.35, -w * 0.62, h - r * 0.42, -w * 0.5, h - r * 0.12);
    s.bezierCurveTo(-w * 0.36, h + r * 0.16, -w * 0.16, h + r * 0.2, 0, h + r * 0.2);
    s.bezierCurveTo(w * 0.16, h + r * 0.2, w * 0.36, h + r * 0.16, w * 0.5, h - r * 0.12);
    s.bezierCurveTo(w * 0.62, h - r * 0.42, w * 1.04, h - r * 0.35, w * 1.02, h - r);
    s.lineTo(w, 0.1);
    s.closePath();
    return s;
  };
  mesh(
    once('plThrone', () => cutout(outline(0.82, 2.36, 0.5), 0.08, 0.05, 16, 3)),
    gold(),
    throne,
    [0, 0, -0.05],
  );
  // the padding: velvet with buttons, puffed up in between
  mesh(
    once('plPad', () => {
      const w = 0.68;
      const h = 2.14;
      const nu = 56;
      const nv = 110;
      const pos: number[] = [];
      const idx: number[] = [];
      const edge = outline(0.7, 2.2, 0.44).getSpacedPoints(220);
      const wide = (y: number) => edge.reduce((m, p) => (Math.abs(p.y - y) < 0.03 ? Math.max(m, Math.abs(p.x)) : m), 0) || 0.02;
      for (let j = 0; j <= nv; j++) {
        const y = 0.14 + (h - 0.02) * (j / nv);
        const x1 = Math.min(w * 1.05, wide(y));
        for (let i = 0; i <= nu; i++) {
          const u = (i / nu) * 2 - 1;
          const x = u * x1;
          // diamonds: pulled in at every button
          const p = (x / 0.27 + y / 0.3) * Math.PI * 0.5;
          const q = (x / 0.27 - y / 0.3) * Math.PI * 0.5;
          const puff = Math.sqrt(Math.abs(Math.sin(p) * Math.sin(q)));
          const rim = Math.min(1, (1 - Math.abs(u)) * 7) * Math.min(1, j / 5, (nv - j) / 5);
          pos.push(x, y, rim * (0.05 + 0.055 * puff));
        }
      }
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) idx.push(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }),
    velvet,
    throne,
    [0, 0, 0.075],
  );
  // the back is worth looking at too: a frame, and his paw in velvet
  mesh(
    once('plThroneB', () => cutout(outline(0.66, 2.14, 0.42), 0.02, 0.012, 16, 2)),
    velvet,
    throne,
    [0, 0.02, -0.13],
  );
  const seal = group(throne, parts, [0, 1.3, -0.15], [0, Math.PI, 0]);
  pawCrest(seal, gold(), 0.62, 0);
  pack(seal);
  for (let j = 1; j < 8; j++)
    for (let i = -2; i <= 2; i++) {
      if ((i + j) % 2) continue;
      if (j === 7 && Math.abs(i) > 1) continue;
      mesh(ball(), gold(), throne, [i * 0.27, j * 0.3, 0.135], [0, 0, 0], [0.026, 0.026, 0.016]);
    }
  for (const s of [1, -1]) {
    // a post on each side, with a lantern of a pearl
    mesh(
      once('plPost', () =>
        lathe(
          [
            [0.001, 0],
            [0.1, 0],
            [0.1, 0.06],
            [0.062, 0.1],
            [0.05, 0.6],
            [0.075, 0.68],
            [0.05, 0.76],
            [0.046, 1.5],
            [0.08, 1.58],
            [0.05, 1.66],
            [0.05, 1.82],
            [0.09, 1.88],
            [0.09, 1.92],
            [0.001, 1.94],
          ],
          24,
        ),
      ),
      gold(),
      throne,
      [0.88 * s, 0, 0],
    );
    mesh(ball(), pearl(), throne, [0.88 * s, 2.03, 0], [0, 0, 0], [0.1, 0.1, 0.1]);
    mesh(
      once('plTip', () => new THREE.ConeGeometry(0.03, 0.1, 14)),
      gold(),
      throne,
      [0.88 * s, 2.16, 0],
    );
    for (const y of [0.68, 1.58]) mesh(ball(), ruby, throne, [0.88 * s, y, 0.075], [0, 0, 0], [0.028, 0.034, 0.018]);
  }
  // the crest: rays, a big ruby and a small crown of its own
  for (let i = 0; i < 11; i++) {
    const a = (i / 10 - 0.5) * 2.7;
    mesh(
      once('plSun', () => new THREE.ConeGeometry(0.035, 0.3, 4).translate(0, 0.29, 0).scale(1, 1, 0.45)),
      gold(),
      throne,
      [0, 2.42, 0.02],
      [0, 0, -a],
      [1, i % 2 ? 0.82 : 1.08, 1],
    );
  }
  mesh(
    once('plCrest', () =>
      lathe(
        [
          [0.001, 0.05],
          [0.13, 0.04],
          [0.165, 0.01],
          [0.165, -0.02],
          [0.001, -0.02],
        ],
        40,
      ).rotateX(H),
    ),
    gold(),
    throne,
    [0, 2.42, 0.06],
  );
  mesh(ball(), ruby, throne, [0, 2.42, 0.1], [0, 0, 0], [0.105, 0.105, 0.045]);
  for (let i = 0; i < 14; i++) mesh(ball(), pearl(), throne, [Math.sin((i / 14) * TAU) * 0.136, 2.42 + Math.cos((i / 14) * TAU) * 0.136, 0.1], [0, 0, 0], [0.019, 0.019, 0.019]);
  pack(throne);

  /* ---- a sceptre and an orb, never far from his paws ---- */
  const staff = group(cat.root, parts, [1.12, 0.16, 0.5], [0, 0, -0.14]);
  mesh(
    once('plStaff', () =>
      lathe(
        [
          [0.001, 0],
          [0.034, 0.02],
          [0.045, 0.06],
          [0.024, 0.1],
          [0.024, 0.5],
          [0.042, 0.53],
          [0.024, 0.56],
          [0.024, 0.98],
          [0.055, 1.03],
          [0.03, 1.08],
          [0.001, 1.09],
        ],
        18,
      ),
    ),
    gold(),
    staff,
  );
  for (let i = 0; i < 4; i++) mesh(lily(), gold(), staff, [Math.sin((i * TAU) / 4) * 0.03, 1.06, Math.cos((i * TAU) / 4) * 0.03], [0.42, (i * TAU) / 4, 0], [0.8, 0.8, 0.8]).rotation.order = 'YXZ';
  mesh(
    once('plLozenge', () => new THREE.OctahedronGeometry(1, 0)),
    ruby,
    staff,
    [0, 1.26, 0],
    [0, 0.4, 0],
    [0.085, 0.115, 0.085],
  );
  mesh(ball(), pearl(), staff, [0, 1.41, 0], [0, 0, 0], [0.03, 0.03, 0.03]);
  pack(staff);
  const orb = group(cat.root, parts, [-1.1, 0.42, 0.55]);
  mesh(ball(), sapphire, orb, [0, 0, 0], [0, 0, 0], [0.165, 0.165, 0.165]);
  mesh(hoop('plOrb', 0.167, 0.02), gold(), orb);
  mesh(
    once('plOrbA', () => new THREE.TorusGeometry(0.167, 0.018, 9, 40, Math.PI)),
    gold(),
    orb,
  );
  for (let i = 0; i < 10; i++) mesh(ball(), i % 2 ? pearl() : ruby, orb, [Math.sin((i / 10) * TAU) * 0.186, 0, Math.cos((i / 10) * TAU) * 0.186], [0, 0, 0], [0.017, 0.017, 0.017]);
  const orbTop = group(orb, parts, [0, 0.25, 0]);
  pawCrest(orbTop, gold(), 0.15, 0);
  mesh(ball(), gold(), orbTop, [0, -0.07, 0], [0, 0, 0], [0.035, 0.03, 0.035]);
  pack(orbTop);

  const dust = drift(cat.root, parts, {
    map: starDot(),
    colors: ['#ffe9a8', '#ffd36a', '#ffffff'],
    n: 26,
    inner: 0.7,
    radius: 1.5,
    height: 2.6,
    size: 0.085,
    speed: 0.05,
    swirl: 0.18,
    sway: 0.08,
    spin: 0.8,
    add: true,
    opacity: 0.9,
  });
  return (t) => {
    robe.rotation.x = Math.sin(t * 1.1) * 0.016;
    robe.rotation.z = Math.sin(t * 0.8) * 0.012;
    medal.rotation.z = Math.sin(t * 1.4) * 0.05;
    top.rotation.y = Math.sin(t * 0.7) * 0.5;
    staff.position.y = 0.16 + Math.sin(t * 1.2) * 0.05;
    staff.rotation.set(0, t * 0.35, -0.14 + Math.sin(t * 0.9) * 0.03);
    orb.position.y = 0.42 + Math.sin(t * 1.2 + 2) * 0.05;
    orb.rotation.y = -t * 0.5;
    dust(t);
  };
};

/* ================================================================== */
/* The keeper of the stars                                              */
/* ================================================================== */

/** star pictures that nobody has seen before: a cat, a fish, a ball of wool and a paw */
const PICTURES: [number, number][][] = [
  [
    [-40, 30],
    [-44, -10],
    [-34, -46],
    [-14, -22],
    [14, -22],
    [34, -46],
    [44, -10],
    [40, 30],
    [0, 48],
    [-40, 30],
  ],
  [
    [-52, 0],
    [-18, -26],
    [20, -14],
    [48, -30],
    [44, 0],
    [48, 30],
    [20, 14],
    [-18, 26],
    [-52, 0],
  ],
  [
    [-30, 10],
    [-20, -22],
    [12, -30],
    [32, -8],
    [22, 24],
    [-10, 32],
    [-30, 10],
    [12, -30],
  ],
  [
    [-34, -8],
    [-14, -34],
    [14, -34],
    [34, -8],
    [18, 14],
    [0, 34],
    [-18, 14],
    [-34, -8],
  ],
];
function picture(g: G, k: number, x: number, y: number, size: number, turn = 0) {
  const pts = PICTURES[k % 4];
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(size, size);
  g.strokeStyle = 'rgba(190,214,255,.75)';
  g.lineWidth = 2.6;
  g.beginPath();
  pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
  g.stroke();
  pts.forEach(([a, b], i) => drawStar(g, a, b, i % 3 ? 8 : 12, i % 3 ? 2.6 : 3.6, i % 2 ? '#fff' : '#ffe9a0', 4));
  g.restore();
}
const nightCloth = () =>
  make('plNight', 1024, (g, s) => {
    g.drawImage(galaxyTexture().image as CanvasImageSource, 0, 0, s, s);
    const d = g.createLinearGradient(0, 0, 0, s);
    d.addColorStop(0, 'rgba(12,6,48,.7)');
    d.addColorStop(0.55, 'rgba(40,20,120,.15)');
    d.addColorStop(1, 'rgba(255,120,210,.32)');
    g.fillStyle = d;
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) picture(g, x + y * 2, (x + (y % 2 ? 0.75 : 0.25)) * (s / 6), s * (0.27 + y * 0.21), 0.94 + y * 0.12, ((x * 7 + y * 3) % 5) * 0.12 - 0.24);
    // the horizon: a line of gold, moons and little stars
    g.fillStyle = g.strokeStyle = '#ffdf8a';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, s * 0.93);
    g.lineTo(s, s * 0.93);
    g.stroke();
    for (let i = 0; i < 24; i++) {
      const x = (i + 0.5) * (s / 24);
      if (i % 2) drawStar(g, x, s * 0.895, 13, 4, '#fff3c0', 4);
      else {
        g.fillStyle = '#ffdf8a';
        g.beginPath();
        g.arc(x, s * 0.895, 11, 0.6, TAU - 0.6);
        g.arc(x + 7, s * 0.895, 9, TAU - 0.9, 0.9, true);
        g.fill();
      }
    }
  });
const chart = () =>
  make('plChart', 1024, (g, s) => {
    g.translate(s / 2, s / 2);
    g.shadowColor = '#a98bff';
    g.shadowBlur = 16;
    const ring = (r: number, w: number, c: string) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
    };
    ring(s * 0.47, 6, '#ffe29a');
    ring(s * 0.44, 2.5, 'rgba(255,226,154,.8)');
    ring(s * 0.3, 3, 'rgba(190,170,255,.8)');
    for (let i = 0; i < 96; i++) {
      g.save();
      g.rotate((i / 96) * TAU);
      g.fillStyle = '#ffe29a';
      g.fillRect(-1.5, -s * 0.47, 3, i % 8 ? 10 : 22);
      g.restore();
    }
    for (let i = 0; i < 8; i++) {
      g.save();
      g.rotate((i / 8) * TAU);
      picture(g, i, 0, -s * 0.37, 0.95, 0);
      g.restore();
      // the moon grows and shrinks around the circle
      const a = ((i + 0.5) / 8) * TAU;
      g.save();
      g.translate(Math.sin(a) * s * 0.37, -Math.cos(a) * s * 0.37);
      g.fillStyle = 'rgba(255,226,154,.28)';
      g.beginPath();
      g.arc(0, 0, 20, 0, TAU);
      g.fill();
      g.fillStyle = '#ffe9b0';
      g.beginPath();
      g.arc(0, 0, 20, -H, H);
      g.ellipse(0, 0, Math.abs(Math.cos((i / 8) * TAU)) * 19 + 1, 20, 0, H, -H, i > 2 && i < 6);
      g.fill();
      g.restore();
    }
  });
const star5 = (R: number, r: number, n = 5) => {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU;
    const k = i % 2 ? r : R;
    (i ? s.lineTo : s.moveTo).call(s, Math.sin(a) * k, Math.cos(a) * k);
  }
  s.closePath();
  return s;
};
/** a moon with its horns up; `r2` and `d` decide how thin it is */
const crescent = (r2: number, d: number) => {
  const y = (1 - r2 * r2 + d * d) / (2 * d);
  const a = Math.asin(y);
  const b = Math.atan2(y - d, Math.cos(a));
  const s = new THREE.Shape();
  s.absarc(0, 0, 1, a, Math.PI - a, true);
  s.absarc(0, d, r2, Math.PI - b, TAU + b, false);
  return s;
};

const celestial: SkinBuilder = (cat, parts) => {
  const shine = mat('plShine', () => lit('#ffe08a', 0.62));
  const starlight = mat('plStarlight', () => lit('#dfe6ff', 0.85));
  const violet = stone('#9a7bff');
  const night = mat(
    'plNightM',
    () =>
      new THREE.MeshPhysicalMaterial({
        map: nightCloth(),
        emissiveMap: nightCloth(),
        emissive: '#ffffff',
        emissiveIntensity: 0.42,
        roughness: 0.55,
        sheen: 1,
        sheenColor: new THREE.Color('#b7a0ff'),
        sheenRoughness: 0.4,
        vertexColors: true,
        side: THREE.DoubleSide,
      }),
  );
  const gown = mat('plGown', () => {
    const t = galaxyTexture();
    return new THREE.MeshPhysicalMaterial({
      map: t,
      emissiveMap: t,
      emissive: '#ffffff',
      emissiveIntensity: 0.34,
      roughness: 0.5,
      sheen: 1,
      sheenColor: new THREE.Color('#b7a0ff'),
      sheenRoughness: 0.4,
      side: THREE.DoubleSide,
    });
  });
  const small = () => once('plStarS', () => cutout(star5(0.05, 0.02), 0.01, 0.008, 1, 2).translate(0, 0, -0.005));
  const sharp = () => once('plStar4', () => cutout(star5(0.1, 0.024, 4), 0.012, 0.01, 1, 2).translate(0, 0, -0.006));

  /* ---- a gown of night ---- */
  parts.push(bodyShell(cat, gown, 0.03, 0.98));
  hindParts(cat, parts, gown, gold());
  const body = group(cat.anchors.body, parts);
  mesh(belt('plStarBelt', 0.38, 0.03, 0.045), gold(), body);
  mesh(belt('plStarHem', 0.03, 0.026, 0.036), shine, body);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    const p = onBody(a, 0.09 + (i % 2) * 0.05, 0.045);
    mesh(small(), shine, body, [p.x, p.y, p.z], [0, a, i], [0.75, 0.75, 0.6]).rotation.order = 'YXZ';
  }
  pack(body);
  // the moon grows on his chest: from a sliver to full, and back again
  const phases = group(cat.anchors.neck, parts, [0, 0, 0], [0.05, 0, 0]);
  const hang = (a: number) => V(Math.sin(a) * 0.67, -0.235 - 0.13 * Math.cos(a * 1.35), Math.cos(a) * 0.69);
  const dark = mat('plMoonDark', () => new THREE.MeshPhysicalMaterial({ color: '#2a1c6a', roughness: 0.4, clearcoat: 0.6 }));
  const moonLit = mat('plMoonLit', () => new THREE.MeshPhysicalMaterial({ color: '#fff3cf', roughness: 0.35, clearcoat: 0.8, emissive: '#ffe3a0', emissiveIntensity: 0.4 }));
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.262;
    const o = new THREE.Group();
    o.position.copy(hang(a));
    o.rotation.set(-0.12, a, 0, 'YXZ');
    phases.add(o);
    const R = 0.074 - Math.abs(i) * 0.0065;
    mesh(
      once('plPhaseR', () => new THREE.TorusGeometry(1.08, 0.13, 8, 34)),
      gold(),
      o,
      [0, 0, 0.004],
      [0, 0, 0],
      [R, R, R],
    );
    mesh(ball(), i ? dark : moonLit, o, [0, 0, 0], [0, 0, 0], [R, R, R * 0.36]);
    if (i) {
      const thin = [0, 0.94, 0.62, 0.3][Math.abs(i)];
      mesh(
        once('plPhase' + Math.abs(i), () => {
          const s = new THREE.Shape();
          s.absarc(0, 0, 0.97, -H, H, false);
          const e = new THREE.EllipseCurve(0, 0, 0.97 * Math.abs(1 - 2 * thin) + 0.001, 0.97, H, -H, thin <= 0.5, 0).getPoints(24);
          for (const q of e) s.lineTo(q.x, q.y);
          return cutout(s, 0.1, 0.03, 20, 2);
        }),
        moonLit,
        o,
        [0, 0, R * 0.28],
        [0, 0, i > 0 ? Math.PI : 0],
        [R, R, R],
      );
    }
  }
  mesh(
    once('plPhaseC', () =>
      tube(
        Array.from({ length: 30 }, (_, i) => hang((i / 29 - 0.5) * 3).setLength(hang((i / 29 - 0.5) * 3).length() * 0.985)),
        0.009,
        80,
        6,
      ),
    ),
    gold(),
    phases,
  );

  /* ---- the cloak: the whole sky, down to the horizon ---- */
  const cloak = group(cat.anchors.neck, parts, [0, 0, -0.02]);
  const d = drape({
    arc: 4.1,
    path: [
      [0.38, 0.02],
      [0.58, -0.14],
      [0.8, -0.42],
      [0.95, -0.68],
      [1.16, -0.86],
      [1.46, -0.905],
    ],
    folds: 9,
    amp: 0.085,
  });
  mesh(d.geo, night, cloak);
  mesh(tube(d.hem, 0.017, 260, 7), shine, cloak);
  for (const e of [d.left, d.right]) mesh(tube(e, 0.02, 60, 7), gold(), cloak);
  d.hem.forEach((p, i) => {
    if (i % 6 !== 3) return;
    mesh(small(), i % 12 === 3 ? starlight : shine, cloak, [p.x * 1.05, p.y + 0.045, p.z * 1.05], [-0.7, Math.atan2(p.x, p.z), 0], [0.95, 0.95, 0.8]).rotation.order = 'YXZ';
  });
  pack(cloak);
  // a high collar with stars on its points
  const collar = group(cat.anchors.neck, parts, [0, 0, 0], [0.1, 0, 0]);
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + (i / 12 - 0.5) * 3.7;
    const front = 1 - Math.abs(i / 12 - 0.5) * 2;
    const h = 0.2 + front * 0.2;
    const g = group(collar, parts, [Math.sin(a) * 0.42, -0.03, Math.cos(a) * 0.42], [0.5, a, 0]);
    g.rotation.order = 'YXZ';
    mesh(
      once('plRib', () =>
        lathe(
          [
            [0.016, 0],
            [0.012, 0.5],
            [0.006, 1],
          ],
          8,
        ),
      ),
      gold(),
      g,
      [0, 0, 0],
      [0, 0, 0],
      [1, h, 1],
    );
    mesh(small(), i % 2 ? starlight : shine, g, [0, h + 0.03, 0], [0, 0, 0], [0.95, 0.95, 0.8]);
    g.updateMatrix();
  }
  mesh(
    once('plCollar', () => {
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      const n = 72;
      for (let j = 0; j <= 6; j++)
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          const a = Math.PI + (u - 0.5) * 3.7;
          const h = (0.2 + (1 - Math.abs(u - 0.5) * 2) * 0.2) * (1 - 0.24 * Math.sin(((u * 12) % 1) * Math.PI)) * (j / 6);
          const r = 0.42 + Math.sin(0.5) * h;
          pos.push(Math.sin(a) * r, -0.03 + Math.cos(0.5) * h, Math.cos(a) * r);
          uv.push(u * 2, (j / 6) * 0.4);
        }
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < n; i++) idx.push(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }),
    gown,
    collar,
  );
  mesh(hoop('plCollarR', 0.42, 0.036, 56), gold(), collar, [0, -0.03, 0]);
  const pin = group(cat.anchors.neck, parts, [0, -0.12, 0.56], [-0.1, 0, 0]);
  mesh(
    once('plPinMoon', () => cutout(crescent(0.8, 0.34), 0.12, 0.05, 30, 3).translate(0, 0, -0.06).scale(0.12, 0.12, 0.12)),
    gold(),
    pin,
  );
  mesh(sharp(), starlight, pin, [0, 0.04, 0.02], [0, 0, 0], [0.8, 0.8, 0.8]);
  for (const s of [1, -1]) mesh(ball(), violet, pin, [0.145 * s, 0.02, -0.02], [0, 0, 0], [0.026, 0.034, 0.018]);

  /* ---- legs ---- */
  frontLegs(cat, parts, (g) => {
    mesh(
      once('plNightS', () =>
        uvs(
          cuff('plNightS0', [
            [0.12, 0.03],
            [0.148, -0.08],
            [0.156, -0.26],
            [0.176, -0.42],
          ]).clone(),
          1,
          0.5,
        ),
      ),
      gown,
      g,
    );
    mesh(hoop('plNightC', 0.176, 0.017), shine, g, [0, -0.42, 0]);
    for (const [y, r] of [
      [-0.5, 0.139],
      [-0.545, 0.139],
      [-0.59, 0.139],
    ])
      mesh(hoop('plNightR', 0.139, 0.01), y === -0.545 ? starlight : gold(), g, [0, y, 0], [0, 0, 0], [r / 0.139, 1, r / 0.139]);
    mesh(
      once('plToe', () => new THREE.SphereGeometry(0.14, 24, 14, 0, TAU, 0, H * 1.05)),
      gold(),
      g,
      [0, -0.715, 0.05],
      [0.1, 0, 0],
      [1.02, 0.76, 1.27],
    );
    mesh(sharp(), starlight, g, [0, -0.22, 0.165], [-0.05, 0, 0], [0.62, 0.62, 0.7]);
  });

  /* ---- the crown of seven stars ---- */
  const head = onHead(cat, parts);
  const low = (a: number) => 0.9 - 0.32 * (1 - Math.cos(a)) * 0.5;
  const band = (dp: number, off: number, r: number) =>
    tube(
      Array.from({ length: 60 }, (_, i) => (i / 60) * TAU).map((a) => headYP(a, low(a) + dp, off)),
      r,
      130,
      8,
      true,
    );
  mesh(
    once('plBand', () => band(0, 0.03, 0.024)),
    gold(),
    head,
  );
  mesh(
    once('plBandS', () => band(0.075, 0.03, 0.011)),
    shine,
    head,
  );
  const rays: [number, number][] = [
    [0, 0.5],
    [0.46, 0.36],
    [-0.46, 0.36],
    [0.95, 0.3],
    [-0.95, 0.3],
    [1.5, 0.25],
    [-1.5, 0.25],
  ];
  for (const [a, h] of rays) {
    const g = new THREE.Group();
    g.position.copy(headYP(a, low(a) + 0.04, 0.03));
    g.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.sin(a) * 0.42, 1, Math.cos(a) * 0.3).normalize());
    head.add(g);
    parts.push(g);
    mesh(
      once('plRayS', () =>
        lathe(
          [
            [0.02, 0],
            [0.009, 0.8],
            [0.004, 1],
          ],
          8,
        ),
      ),
      gold(),
      g,
      [0, 0, 0],
      [0, 0, 0],
      [1, h, 1],
    );
    mesh(sharp(), a ? shine : starlight, g, [0, h + 0.05, 0], [0, 0, 0], a ? [0.9, 0.9, 0.9] : [1.45, 1.45, 1.2]);
    mesh(ball(), violet, g, [0, 0.02, 0.016], [0, 0, 0], [0.028, 0.034, 0.02]);
    if (a) {
      // threads of light from star to star
      const p = V(0, h * 0.42, 0);
      mesh(ball(), pearl(), g, [p.x, p.y, 0.012], [0, 0, 0], [0.017, 0.017, 0.017]);
    }
  }
  const third = new THREE.Group();
  head.add(third);
  parts.push(third);
  faceOut(third, 0, 0.62, 0.035);
  mesh(
    once('plPinMoonS', () => cutout(crescent(0.8, 0.34), 0.12, 0.05, 30, 3).translate(0, 0, -0.06).scale(0.085, 0.085, 0.085)),
    shine,
    third,
  );
  mesh(ball(), violet, third, [0, 0.03, 0.01], [0, 0, 0], [0.028, 0.028, 0.02]);
  const halo = glowSprite('#cdbcff', 0.9, 0.4);
  halo.position.copy(headYP(0, 0.94, 0.5));
  head.add(halo);
  parts.push(halo);

  /* ---- his moon, with stars on strings ---- */
  const moon = group(cat.root, parts, [0, 1.62, -0.72], [0, 0, 0.2]);
  mesh(
    once('plMoon', () => cutout(crescent(0.905, 0.19), 0.09, 0.045, 60, 4).translate(0, 0, -0.045).scale(1.24, 1.24, 1)),
    mat('plMoonM', () => new THREE.MeshPhysicalMaterial({ color: '#ffeab0', roughness: 0.38, clearcoat: 0.7, emissive: '#ffcf6a', emissiveIntensity: 0.42 })),
    moon,
  );
  mesh(
    once('plMoonE', () =>
      tube(
        Array.from({ length: 50 }, (_, i) => {
          const a = 0.67 - (i / 49) * (Math.PI + 1.34);
          return V(Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0);
        }),
        0.014,
        160,
        6,
      ),
    ),
    gold(),
    moon,
  );
  // craters
  for (const [a, r] of [
    [-1.2, 0.05],
    [-1.75, 0.036],
    [-0.7, 0.032],
    [-2.2, 0.045],
  ] as const)
    mesh(
      once('plCrater', () => new THREE.TorusGeometry(1, 0.22, 8, 26)),
      mat('plCraterM', () => new THREE.MeshStandardMaterial({ color: '#e8b75a', roughness: 0.6 })),
      moon,
      [Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0.092],
      [0, 0, 0],
      [r, r, r * 0.5],
    );
  pack(moon);
  const strings: THREE.Group[] = [];
  for (const [x, y, len, k] of [
    [1.0, 0.63, 0.42, 0],
    [-1.0, 0.63, 0.56, 1],
    [1.17, 0.2, 0.34, 2],
    [-1.17, 0.2, 0.3, 3],
  ] as const) {
    const g = group(moon, parts, [x, y, 0.02], [0, 0, -0.2]);
    mesh(
      once('plString', () => new THREE.CylinderGeometry(0.0055, 0.0055, 1, 5).translate(0, -0.5, 0)),
      gold(),
      g,
      [0, 0, 0],
      [0, 0, 0],
      [1, len, 1],
    );
    if (k % 2) mesh(sharp(), starlight, g, [0, -len - 0.06, 0], [0, 0, 0], [0.95, 0.95, 1]);
    else mesh(small(), shine, g, [0, -len - 0.05, 0], [0, 0, 0], [1.5, 1.5, 1.3]);
    mesh(ball(), violet, g, [0, -len * 0.5, 0], [0, 0, 0], [0.02, 0.028, 0.02]);
    strings.push(g);
  }
  const glow = glowSprite('#ffe0a0', 3.4, 0.3);
  glow.position.set(0, 1.55, -0.95);
  cat.root.add(glow);
  parts.push(glow);

  /* ---- a few planets that go round him ---- */
  const sky = group(cat.root, parts, [0, 1.0, 0]);
  const planet = group(sky, parts);
  mesh(
    ball(),
    mat('plPlanet', () => new THREE.MeshPhysicalMaterial({ color: '#ff9ac8', roughness: 0.4, clearcoat: 0.7, emissive: '#c0408a', emissiveIntensity: 0.25 })),
    planet,
    [0, 0, 0],
    [0, 0, 0],
    [0.12, 0.12, 0.12],
  );
  mesh(
    once('plRing', () => new THREE.TorusGeometry(0.2, 0.018, 8, 44).rotateX(H).scale(1, 0.4, 1)),
    shine,
    planet,
    [0, 0, 0],
    [0.3, 0, 0.35],
  );
  mesh(
    once('plRing2', () => new THREE.TorusGeometry(0.155, 0.01, 8, 44).rotateX(H).scale(1, 0.4, 1)),
    starlight,
    planet,
    [0, 0, 0],
    [0.3, 0, 0.35],
  );
  const earth = group(sky, parts);
  mesh(
    ball(),
    mat('plPlanet2', () => new THREE.MeshPhysicalMaterial({ color: '#6fe0e8', roughness: 0.35, clearcoat: 0.8, emissive: '#1a7aa0', emissiveIntensity: 0.3 })),
    earth,
    [0, 0, 0],
    [0, 0, 0],
    [0.085, 0.085, 0.085],
  );
  mesh(ball(), pearl(), earth, [0.14, 0.04, 0], [0, 0, 0], [0.026, 0.026, 0.026]);
  const comet = group(sky, parts);
  mesh(sharp(), starlight, comet, [0, 0, 0], [0, 0, 0], [0.9, 0.9, 1]);

  const ground = floorLight(cat, parts, chart(), '#d9ccff', 3.1);
  const dust = drift(cat.root, parts, {
    map: starDot(),
    colors: ['#ffffff', '#ffe9a8', '#c8b4ff'],
    n: 46,
    inner: 0.4,
    radius: 1.5,
    height: 2.9,
    size: 0.09,
    speed: 0.045,
    swirl: 0.2,
    sway: 0.08,
    spin: 1,
    add: true,
  });
  const rise = embers(cat.root, parts, { color: '#8f6cff', hot: '#ffffff', n: 20, radius: 1.2, height: 2, size: 0.03, speed: 0.12, swirl: 0.8 });
  const light = shine as THREE.MeshStandardMaterial;
  return (t) => {
    cloak.rotation.x = Math.sin(t * 1.1) * 0.016;
    cloak.rotation.z = Math.sin(t * 0.8) * 0.012;
    (night as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.42 + Math.sin(t * 1.6) * 0.1;
    light.emissiveIntensity = 0.62 + Math.sin(t * 2.3) * 0.18;
    halo.material.opacity = 0.34 + Math.sin(t * 2.3 + 1) * 0.14;
    glow.material.opacity = 0.27 + Math.sin(t * 0.9) * 0.05;
    moon.position.y = 1.62 + Math.sin(t * 0.7) * 0.035;
    moon.rotation.z = 0.2 + Math.sin(t * 0.5) * 0.05;
    strings.forEach((g, i) => (g.rotation.z = -moon.rotation.z + Math.sin(t * 1.3 + i * 1.7) * 0.1));
    planet.position.set(Math.cos(t * 0.45) * 1.42, 0.25 + Math.sin(t * 0.9) * 0.1, Math.sin(t * 0.45) * 1.42);
    planet.rotation.y = t * 0.6;
    earth.position.set(Math.cos(t * 0.6 + 2.3) * 1.25, -0.25 + Math.sin(t * 0.8) * 0.1, Math.sin(t * 0.6 + 2.3) * 1.25);
    earth.rotation.y = t * 1.6;
    comet.position.set(Math.cos(-t * 0.8 + 4) * 1.36, 0.75 + Math.sin(t * 1.1) * 0.14, Math.sin(-t * 0.8 + 4) * 1.36);
    comet.rotation.z = t * 1.2;
    ground.rotation.z = t * 0.025;
    dust(t);
    rise(t);
  };
};

export const PALACE: Partial<Record<SkinId, SkinBuilder>> = { royal, celestial };
