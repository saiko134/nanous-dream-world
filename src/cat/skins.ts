/**
 * Skin & accessory builders. Every skin is a set of 3D parts that clip onto
 * the cat's anchors (head top, face, neck, back, body, sleeves). Because the
 * one Cat class is used in every screen, a skin defined here automatically
 * appears in the hub, both games, Locker, Shop, leaderboard and results.
 */
import * as THREE from 'three';
import { SKIN_OCCUPIES, type AccessoryId, type AccessorySlot, type SkinId } from '../config/cosmetics';
import type { Cat, CatLook } from './CatRig';
import { ermineTexture, galaxyTexture, knitTexture, pyjamaTexture, strawberryTexture, velvetTexture } from './textures';
import { heartShape, starShape } from '../three/builder';

export interface LookBuild {
  update?: (t: number, dt: number) => void;
  dispose: () => void;
}

/* ---------------- shared materials ---------------- */

let _gold: THREE.MeshStandardMaterial | null = null;
const gold = () =>
  (_gold ??= new THREE.MeshStandardMaterial({ color: '#f4c867', metalness: 0.95, roughness: 0.26, emissive: '#5a3a08', emissiveIntensity: 0.18 }));
const glowGold = () => new THREE.MeshStandardMaterial({ color: '#ffe7a3', metalness: 0.4, roughness: 0.3, emissive: '#ffcf6a', emissiveIntensity: 1.1 });
const gem = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, metalness: 0, clearcoat: 1, emissive: c, emissiveIntensity: 0.25 });
const satin = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.38, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.3, clearcoat: 0.3 });
const cloth = (map: THREE.Texture, rough = 0.92) => new THREE.MeshStandardMaterial({ map, roughness: rough, side: THREE.DoubleSide });
const plain = (c: string, rough = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p);
  m.rotation.set(...r);
  m.scale.set(...s);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** A clothing shell that follows the torso lathe, slightly inflated. */
function bodyShell(cat: Cat, mat: THREE.Material, inflate = 0.05, top = 0.97): THREE.Mesh {
  const prof: [number, number][] = [
    [0.47, 0.0],
    [0.62, 0.1],
    [0.66, 0.3],
    [0.62, 0.5],
    [0.53, 0.72],
    [0.41, 0.9],
    [0.33, top],
  ];
  const geo = new THREE.LatheGeometry(
    prof.map(([r, y]) => new THREE.Vector2(r + inflate, y)),
    40,
  );
  return mesh(geo, mat, cat.anchors.body);
}

function sleeves(cat: Cat, mat: THREE.Material, cuffMat?: THREE.Material) {
  const out: THREE.Mesh[] = [];
  for (const a of [cat.anchors.legFL, cat.anchors.legFR]) {
    out.push(mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.46, 20, 1, true), mat, a, [0, -0.22, 0]));
    if (cuffMat) out.push(mesh(new THREE.TorusGeometry(0.145, 0.04, 8, 22), cuffMat, a, [0, -0.45, 0], [Math.PI / 2, 0, 0]));
  }
  return out;
}

/** Cape/cloak: open cone hanging from the neck around the back. */
function cape(cat: Cat, mat: THREE.Material, trimMat: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(0, -0.02, -0.02);
  cat.anchors.neck.add(g);
  const L = 3.7;
  const geo = new THREE.CylinderGeometry(0.36, 0.86, 1.02, 36, 6, true, Math.PI - L / 2, L);
  // gentle folds
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(x, z);
    const k = (0.5 - y / 1.02) * 0.06;
    const r = Math.hypot(x, z) + Math.sin(ang * 7) * k;
    pos.setXYZ(i, Math.sin(ang) * r, y, Math.cos(ang) * r);
  }
  geo.computeVertexNormals();
  const c = mesh(geo, mat, g, [0, -0.5, 0]);
  const trim = mesh(new THREE.TorusGeometry(0.86, 0.035, 8, 48, L), trimMat, g, [0, -1.0, 0], [Math.PI / 2, 0, 0]);
  trim.rotation.z = -(Math.PI - L / 2) - Math.PI / 2 + Math.PI;
  trim.rotation.set(Math.PI / 2, 0, Math.PI / 2 - (Math.PI - L / 2) - L);
  return { group: g, mesh: c, trim };
}

/* ================================================================== */
/* Skins                                                                */
/* ================================================================== */

function royal(cat: Cat, parts: THREE.Object3D[]): LookBuild['update'] {
  // crown
  const crown = new THREE.Group();
  crown.position.set(0.06, -0.03, 0.02);
  crown.rotation.set(-0.12, 0, -0.14);
  cat.anchors.headTop.add(crown);
  parts.push(crown);
  mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.16, 40, 1, true), gold(), crown, [0, 0.05, 0]).material = gold();
  mesh(new THREE.SphereGeometry(0.27, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), plain('#8a1f3d', 0.9), crown, [0, 0.06, 0], [0, 0, 0], [1, 0.6, 1]);
  mesh(new THREE.TorusGeometry(0.275, 0.026, 8, 40), gold(), crown, [0, -0.03, 0], [Math.PI / 2, 0, 0]);
  mesh(new THREE.TorusGeometry(0.3, 0.02, 8, 40), gold(), crown, [0, 0.13, 0], [Math.PI / 2, 0, 0]);
  const pearl = new THREE.MeshPhysicalMaterial({ color: '#fff8ef', roughness: 0.2, iridescence: 0.8, clearcoat: 1 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * 0.29;
    const z = Math.sin(a) * 0.29;
    mesh(new THREE.ConeGeometry(0.06, 0.18, 12), gold(), crown, [x, 0.21, z]);
    mesh(new THREE.SphereGeometry(0.034, 12, 8), pearl, crown, [x, 0.31, z]);
    const gc = ['#e0244e', '#3c6df0', '#26b37a', '#e0244e', '#9b4cf0'][i];
    const gm = mesh(new THREE.SphereGeometry(0.042, 14, 10), gem(gc), crown, [Math.cos(a + 0.63) * 0.3, 0.05, Math.sin(a + 0.63) * 0.3]);
    gm.scale.set(1, 1, 0.55);
    gm.lookAt(new THREE.Vector3(Math.cos(a + 0.63) * 2, 0.05, Math.sin(a + 0.63) * 2).add(crown.position));
  }
  mesh(new THREE.SphereGeometry(0.05, 14, 10), gold(), crown, [0, 0.27, 0]);
  // velvet cape with ermine collar
  const c = cape(cat, cloth(velvetTexture('#8a1f3d'), 0.8), gold());
  parts.push(c.group);
  const ermine = mesh(new THREE.TorusGeometry(0.36, 0.085, 12, 36), cloth(ermineTexture(), 0.95), cat.anchors.neck, [0, -0.02, -0.02], [Math.PI / 2 + 0.25, 0, 0]);
  parts.push(ermine);
  // gold clasp
  parts.push(mesh(new THREE.SphereGeometry(0.06, 14, 10), gold(), cat.anchors.neck, [0, -0.08, 0.36], [0, 0, 0], [1, 1, 0.6]));
  return (t) => {
    c.group.rotation.x = Math.sin(t * 1.3) * 0.035;
    c.group.rotation.z = Math.sin(t * 0.9) * 0.02;
  };
}

function cozy(cat: Cat, parts: THREE.Object3D[]): LookBuild['update'] {
  const knit = cloth(knitTexture('#e7a9c8', '#f4c9de'));
  const rib = cloth(knitTexture('#d48db2', '#e6a9c8'));
  parts.push(bodyShell(cat, knit, 0.06, 0.95));
  parts.push(mesh(new THREE.TorusGeometry(0.55, 0.06, 10, 36), rib, cat.anchors.body, [0, 0.06, 0], [Math.PI / 2, 0, 0]));
  // hood resting on the back
  const hood = new THREE.Group();
  hood.position.set(0, 0.86, -0.36);
  hood.rotation.x = -0.5;
  cat.anchors.body.add(hood);
  parts.push(hood);
  mesh(new THREE.SphereGeometry(0.36, 24, 16), knit, hood, [0, 0, 0], [0, 0, 0], [1.2, 0.62, 0.85]);
  mesh(new THREE.TorusGeometry(0.3, 0.06, 10, 28), rib, hood, [0, 0.09, 0.05], [Math.PI / 2 + 0.25, 0, 0], [1.15, 0.85, 1]);
  // neckline + drawstrings
  parts.push(mesh(new THREE.TorusGeometry(0.36, 0.055, 10, 32), rib, cat.anchors.body, [0, 0.94, 0.02], [Math.PI / 2, 0, 0]));
  const cord = plain('#fff4ea', 0.8);
  for (const s of [1, -1]) {
    const pts = [new THREE.Vector3(0.1 * s, 0.93, 0.36), new THREE.Vector3(0.12 * s, 0.78, 0.5), new THREE.Vector3(0.13 * s, 0.6, 0.56)];
    parts.push(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.018, 6), cord, cat.anchors.body));
    parts.push(mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.07, 10), plain('#c9a0ff', 0.4), cat.anchors.body, [0.13 * s, 0.55, 0.565]));
  }
  // kangaroo pocket
  const pocket = mesh(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), rib, cat.anchors.body, [0, 0.33, 0.58], [Math.PI / 2 + 0.15, 0, 0], [1.05, 0.22, 0.55]);
  parts.push(pocket);
  parts.push(...sleeves(cat, knit, rib));
  return undefined;
}

function dreamer(cat: Cat, parts: THREE.Object3D[]): LookBuild['update'] {
  const pj = cloth(pyjamaTexture(), 0.85);
  parts.push(bodyShell(cat, pj, 0.045, 0.96));
  const white = plain('#ffffff', 0.6);
  // collar
  for (const s of [1, -1]) {
    const tri = new THREE.Shape();
    tri.moveTo(0, 0);
    tri.quadraticCurveTo(0.12 * s, -0.02, 0.2 * s, -0.16);
    tri.quadraticCurveTo(0.06 * s, -0.14, 0, 0);
    const geo = new THREE.ExtrudeGeometry(tri, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2 });
    parts.push(mesh(geo, white, cat.anchors.body, [0.02 * s, 0.95, 0.36], [-0.35, 0, 0]));
  }
  // buttons
  for (let i = 0; i < 3; i++) parts.push(mesh(new THREE.SphereGeometry(0.035, 12, 8), gold(), cat.anchors.body, [0, 0.75 - i * 0.2, 0.555 + i * 0.07], [0, 0, 0], [1, 1, 0.5]));
  parts.push(...sleeves(cat, pj, white));
  // bent nightcap with pompom
  const cap = new THREE.Group();
  cap.position.set(-0.02, -0.08, -0.02);
  cap.rotation.set(-0.15, 0, 0.12);
  cat.anchors.headTop.add(cap);
  parts.push(cap);
  const coneGeo = new THREE.ConeGeometry(0.36, 0.95, 32, 16, true);
  coneGeo.translate(0, 0.475, 0);
  const pos = coneGeo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const u = y / 0.95;
    pos.setX(i, pos.getX(i) - 0.62 * u * u);
    pos.setY(i, y * (1 - 0.32 * u * u));
  }
  coneGeo.computeVertexNormals();
  const tex = pyjamaTexture().clone();
  tex.needsUpdate = true;
  const capMesh = mesh(coneGeo, new THREE.MeshStandardMaterial({ map: tex, color: '#9fb2f0', roughness: 0.9, side: THREE.DoubleSide }), cap);
  mesh(new THREE.TorusGeometry(0.35, 0.075, 12, 32), plain('#fffaf2', 0.95), cap, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
  const pom = mesh(new THREE.SphereGeometry(0.11, 20, 14), plain('#fffaf2', 0.98), cap, [-0.62, 0.64, 0]);
  return (t) => {
    capMesh.rotation.z = Math.sin(t * 1.1) * 0.04;
    pom.position.set(-0.62 + Math.sin(t * 1.1) * 0.03, 0.64 + Math.cos(t * 2.2) * 0.01, 0);
  };
}

function strawberry(cat: Cat, parts: THREE.Object3D[]): LookBuild['update'] {
  const berry = new THREE.MeshStandardMaterial({ map: strawberryTexture(), roughness: 0.45, side: THREE.DoubleSide });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#53b864', roughness: 0.55, side: THREE.DoubleSide });
  const leafDark = new THREE.MeshStandardMaterial({ color: '#3d9a4f', roughness: 0.6, side: THREE.DoubleSide });
  // hat
  const hat = new THREE.Group();
  hat.position.set(0.02, -0.09, 0.0);
  hat.rotation.set(-0.1, 0, -0.1);
  cat.anchors.headTop.add(hat);
  parts.push(hat);
  const prof: [number, number][] = [
    [0.37, 0],
    [0.41, 0.08],
    [0.4, 0.2],
    [0.34, 0.33],
    [0.23, 0.45],
    [0.1, 0.54],
    [0.001, 0.58],
  ];
  mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 36), berry, hat);
  const leaf = (len: number, wid: number) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(wid, len * 0.45, 0, len);
    s.quadraticCurveTo(-wid, len * 0.45, 0, 0);
    return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.008, bevelSegments: 1 });
  };
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const l = new THREE.Group();
    l.position.set(Math.sin(a) * 0.34, 0.03, Math.cos(a) * 0.34);
    l.rotation.y = a;
    hat.add(l);
    mesh(leaf(0.24, 0.09), i % 2 ? leafMat : leafDark, l, [0, 0, 0], [1.9, 0, 0]);
  }
  mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.12, 8), leafDark, hat, [0, 0.62, 0], [0, 0, 0.3]);
  // body suit + leafy collar
  parts.push(bodyShell(cat, berry, 0.045, 0.95));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const l = new THREE.Group();
    l.position.set(Math.sin(a) * 0.34, 0.94, Math.cos(a) * 0.34);
    l.rotation.y = a;
    cat.anchors.body.add(l);
    parts.push(l);
    mesh(leaf(0.22, 0.1), i % 2 ? leafMat : leafDark, l, [0, 0, 0], [2.05, 0, 0]);
  }
  parts.push(...sleeves(cat, berry, leafMat));
  // rosy blush on the cheeks
  const blush = new THREE.MeshBasicMaterial({ color: '#ff7fa6', transparent: true, opacity: 0.5, depthWrite: false });
  for (const s of [1, -1]) parts.push(mesh(new THREE.CircleGeometry(0.07, 20), blush, cat.anchors.face, [0.36 * s, -0.2, -0.05], [0, 0.55 * s, 0]));
  return undefined;
}

function angel(cat: Cat, parts: THREE.Object3D[]): LookBuild['update'] {
  const halo = new THREE.Group();
  halo.position.set(0, 0.3, -0.04);
  halo.rotation.x = 0.3;
  cat.anchors.headTop.add(halo);
  parts.push(halo);
  mesh(new THREE.TorusGeometry(0.33, 0.038, 12, 48), glowGold(), halo, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(64, 64, 20, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,230,160,0.0)');
    grd.addColorStop(0.55, 'rgba(255,225,150,0.55)');
    grd.addColorStop(1, 'rgba(255,220,140,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 1.05),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  glow.rotation.x = -Math.PI / 2;
  halo.add(glow);
  // wings
  const featherMat = new THREE.MeshPhysicalMaterial({ color: '#fffdf8', roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#ffe9c4') });
  const tipMat = new THREE.MeshPhysicalMaterial({ color: '#ffeccc', roughness: 0.45, sheen: 1, sheenColor: new THREE.Color('#ffd89a') });
  const wings: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const w = new THREE.Group();
    // spread out to the sides so the wings peek past the body from the front
    w.position.set(0.26 * s, 0.06, -0.03);
    w.rotation.set(0.1, -0.35 * s, 0.12 * s);
    w.scale.setScalar(1.7);
    cat.anchors.back.add(w);
    parts.push(w);
    for (let i = 0; i < 6; i++) {
      const f = mesh(new THREE.SphereGeometry(1, 16, 10), i < 2 ? tipMat : featherMat, w);
      const len = 0.34 - i * 0.03;
      f.scale.set(0.085, len, 0.035);
      const a = 0.25 + i * 0.22;
      f.position.set(Math.sin(a) * len * 0.9 * s, Math.cos(a) * len * 0.8 + 0.05, 0);
      f.rotation.z = -a * s;
    }
    mesh(new THREE.SphereGeometry(0.1, 14, 10), featherMat, w, [0.05 * s, 0.05, 0], [0, 0, 0], [1.2, 0.9, 0.6]);
    wings.push(w);
  }
  return (t) => {
    halo.position.y = 0.3 + Math.sin(t * 2) * 0.03;
    halo.rotation.z = Math.sin(t * 0.8) * 0.06;
    wings.forEach((w, i) => {
      const s = i === 0 ? 1 : -1;
      w.rotation.z = 0.12 * s + Math.sin(t * 5.2) * 0.2 * s;
    });
  };
}

function celestial(cat: Cat, parts: THREE.Object3D[]): LookBuild['update'] {
  const gtex = galaxyTexture();
  const tex = gtex.clone();
  tex.needsUpdate = true;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const cloak = new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.45, roughness: 0.6, side: THREE.DoubleSide });
  const c = cape(cat, cloak, glowGold());
  parts.push(c.group);
  // crescent diadem
  const dia = new THREE.Group();
  dia.position.set(0, -0.16, 0.44);
  dia.rotation.set(-0.35, 0, 0);
  cat.anchors.headTop.add(dia);
  parts.push(dia);
  mesh(new THREE.TorusGeometry(0.1, 0.028, 10, 24, Math.PI * 1.25), glowGold(), dia, [0, 0, 0], [0, 0, Math.PI * 0.12]);
  mesh(new THREE.SphereGeometry(0.03, 10, 8), gem('#b9a4ff'), dia, [0, -0.02, 0.02]);
  // orbiting stars
  const orbit = new THREE.Group();
  orbit.position.set(0, -0.35, 0);
  cat.anchors.headTop.add(orbit);
  parts.push(orbit);
  const starGeo = new THREE.ExtrudeGeometry(starShape(0.07, 0.03), { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 });
  const stars: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) stars.push(mesh(starGeo, glowGold(), orbit));
  // collar of starlight
  parts.push(mesh(new THREE.TorusGeometry(0.36, 0.04, 10, 36), glowGold(), cat.anchors.neck, [0, -0.02, -0.02], [Math.PI / 2 + 0.25, 0, 0]));
  let acc = 0;
  return (t, dt) => {
    tex.offset.set(t * 0.01, t * 0.004);
    cloak.emissiveIntensity = 0.4 + Math.sin(t * 2) * 0.12;
    c.group.rotation.x = Math.sin(t * 1.2) * 0.03;
    stars.forEach((s, i) => {
      const a = t * 0.9 + (i / 3) * Math.PI * 2;
      s.position.set(Math.cos(a) * 0.95, Math.sin(a * 2) * 0.12 + 0.25, Math.sin(a) * 0.95);
      s.rotation.set(0, -a, t * 2);
    });
    acc += dt;
    if (acc > 0.9) {
      acc = 0;
      cat.fx.burst('sparkle', 1);
    }
  };
}

/** Hidden future Battle Pass skin, only ever rendered as a silhouette. */
function mystery(cat: Cat, parts: THREE.Object3D[]): LookBuild['update'] {
  const m = plain('#2a1f4a', 0.6);
  const hat = new THREE.Group();
  hat.position.set(0, -0.08, 0);
  hat.rotation.set(-0.1, 0, 0.15);
  cat.anchors.headTop.add(hat);
  parts.push(hat);
  mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.03, 40), m, hat, [0, 0.02, 0]);
  const coneGeo = new THREE.ConeGeometry(0.3, 0.9, 28, 12);
  coneGeo.translate(0, 0.45, 0);
  const pos = coneGeo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getY(i) / 0.9;
    pos.setX(i, pos.getX(i) + 0.4 * u * u * u);
  }
  coneGeo.computeVertexNormals();
  mesh(coneGeo, m, hat);
  const c = cape(cat, m, m);
  parts.push(c.group);
  return undefined;
}

/* ================================================================== */
/* Accessories                                                          */
/* ================================================================== */

function accessory(cat: Cat, id: AccessoryId, parts: THREE.Object3D[]) {
  switch (id) {
    case 'pinkBow': {
      const g = new THREE.Group();
      g.position.set(0.44, -0.06, 0.2);
      g.rotation.set(0.15, 0.5, -0.55);
      g.scale.setScalar(1.15);
      cat.anchors.headTop.add(g);
      parts.push(g);
      const mat = satin('#f7a3c3');
      for (const s of [1, -1]) {
        mesh(new THREE.TorusGeometry(0.085, 0.045, 12, 24), mat, g, [0.1 * s, 0, 0], [0, 0, 0], [1.1, 0.75, 0.5]);
        mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.16, 10), mat, g, [0.06 * s, -0.1, 0], [0, 0, 0.45 * s], [1, 1, 0.45]);
      }
      mesh(new THREE.SphereGeometry(0.05, 14, 10), satin('#f28fb5'), g, [0, 0, 0.01], [0, 0, 0], [1, 1, 0.8]);
      break;
    }
    case 'flowerCrown': {
      const g = new THREE.Group();
      cat.anchors.headTop.add(g);
      parts.push(g);
      // The wreath is laid onto the skull itself (CatRig: sphere r 0.62 scaled 1.08/0.94/0.98,
      // centre 0.55 below headTop): each flower sits on the surface and faces along its normal.
      const SA = 0.62 * 1.08;
      const SB = 0.62 * 0.94;
      const SC = 0.62 * 0.98;
      const CY = -0.55;
      const CZ = 0.02;
      const cols = ['#ffb8d2', '#d8c7ff', '#fff3d6', '#ffd29a', '#ffc4e1'];
      const center = plain('#ffd45e', 0.5);
      const leafM = plain('#7ccf8c', 0.6);
      const petal = new THREE.SphereGeometry(0.052, 12, 8);
      const dot = new THREE.SphereGeometry(0.032, 10, 8);
      const leaf = new THREE.SphereGeometry(0.06, 8, 6);
      const FRONT = new THREE.Vector3(0, 0, 1);
      const N = 12;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        // a little lower over the brow, higher at the back, so it frames the face
        const dy = 0.4 - 0.045 * Math.cos(a);
        const k = Math.sqrt(Math.max(0.05, 1 - (dy / SB) ** 2));
        const dx = Math.sin(a);
        const dz = Math.cos(a);
        const r = 1 / Math.sqrt((dx / (SA * k)) ** 2 + (dz / (SC * k)) ** 2);
        const px = dx * r;
        const pz = dz * r;
        const n = new THREE.Vector3(px / SA ** 2, dy / SB ** 2, pz / SC ** 2).normalize();
        const f = new THREE.Group();
        f.position.set(px, CY + dy, CZ + pz).addScaledVector(n, 0.035);
        f.quaternion.setFromUnitVectors(FRONT, n);
        f.rotateZ(i * 0.9);
        g.add(f);
        const pm = plain(cols[i % cols.length], 0.55);
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          mesh(petal, pm, f, [Math.cos(pa) * 0.05, Math.sin(pa) * 0.05, 0], [0, 0, 0], [1, 1, 0.42]);
        }
        mesh(dot, center, f, [0, 0, 0.018]);
        mesh(leaf, leafM, f, [0.11, -0.02, -0.012], [0, 0, 0.5], [1, 0.42, 0.3]);
      }
      break;
    }
    case 'heartGlasses': {
      const g = new THREE.Group();
      g.position.set(0, 0, 0.07);
      cat.anchors.face.add(g);
      parts.push(g);
      const frame = new THREE.MeshPhysicalMaterial({ color: '#ff6fa3', roughness: 0.2, clearcoat: 1 });
      const lens = new THREE.MeshPhysicalMaterial({ color: '#ff9cc4', transparent: true, opacity: 0.38, roughness: 0.05, clearcoat: 1, depthWrite: false });
      for (const s of [1, -1]) {
        const outer = heartShape(0.42);
        const hole = heartShape(0.32);
        outer.holes.push(new THREE.Path(hole.getPoints(24)));
        mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2 }), frame, g, [0.25 * s, 0.01, 0], [0, 0.18 * s, 0]);
        mesh(new THREE.ShapeGeometry(heartShape(0.33)), lens, g, [0.25 * s, 0.01, 0.01], [0, 0.18 * s, 0]);
      }
      mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 12, Math.PI), frame, g, [0, 0.07, 0.01]);
      break;
    }
    case 'bellCollar': {
      const g = new THREE.Group();
      cat.anchors.neck.add(g);
      parts.push(g);
      mesh(new THREE.TorusGeometry(0.37, 0.04, 10, 40), plain('#d9416f', 0.5), g, [0, -0.03, -0.02], [Math.PI / 2 + 0.25, 0, 0]);
      const bell = mesh(new THREE.SphereGeometry(0.075, 18, 14), gold(), g, [0, -0.15, 0.35]);
      mesh(new THREE.TorusGeometry(0.075, 0.008, 6, 20), plain('#3b2408', 0.5), bell, [0, -0.01, 0], [Math.PI / 2, 0, 0]);
      mesh(new THREE.TorusGeometry(0.025, 0.01, 6, 12), gold(), g, [0, -0.07, 0.35]);
      break;
    }
    case 'bowTie': {
      const g = new THREE.Group();
      g.position.set(0, -0.08, 0.37);
      g.rotation.x = -0.25;
      g.scale.setScalar(1.12);
      cat.anchors.neck.add(g);
      parts.push(g);
      // deep ruby velvet: dark in the middle, a soft rosy sheen on the curves
      const v = new THREE.MeshPhysicalMaterial({ color: '#9a1638', roughness: 0.6, sheen: 1, sheenColor: new THREE.Color('#ff7d9f'), sheenRoughness: 0.42 });
      // one puffy wing, narrow at the knot and round at the end; mirrored for the other side
      const wing = new THREE.Shape();
      wing.moveTo(0.02, -0.035);
      wing.quadraticCurveTo(0.09, -0.075, 0.16, -0.095);
      wing.quadraticCurveTo(0.2, 0, 0.16, 0.095);
      wing.quadraticCurveTo(0.09, 0.075, 0.02, 0.035);
      wing.lineTo(0.02, -0.035);
      const wingGeo = new THREE.ExtrudeGeometry(wing, { depth: 0.03, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 10 });
      wingGeo.translate(0, 0, -0.015);
      // the ends sweep back a little, following the chest
      for (const s of [1, -1]) mesh(wingGeo, v, g, [0, 0, 0], [0, 0.18 * s, 0], [s, 1, 1]);
      mesh(new THREE.SphereGeometry(0.052, 14, 10), new THREE.MeshPhysicalMaterial({ color: '#7a1030', roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#ff8fae'), sheenRoughness: 0.4 }), g, [0, 0, 0.025], [0, 0, 0], [1, 0.95, 0.72]);
      break;
    }
    case 'pearlNecklace': {
      const g = new THREE.Group();
      g.position.set(0, -0.03, -0.02);
      g.rotation.x = Math.PI / 2 + 0.25;
      cat.anchors.neck.add(g);
      parts.push(g);
      const pearl = new THREE.MeshPhysicalMaterial({ color: '#fffaf3', roughness: 0.15, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1 });
      const n = 24;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const droop = Math.max(0, Math.cos(a - Math.PI / 2)) * 0.06;
        mesh(new THREE.SphereGeometry(i === Math.round(n / 4) ? 0.05 : 0.036, 14, 10), pearl, g, [Math.cos(a) * 0.39, Math.sin(a) * 0.39 + droop * 0.6, droop]);
      }
      break;
    }
  }
}

/* ================================================================== */

export function buildLook(cat: Cat, look: CatLook): LookBuild {
  const parts: THREE.Object3D[] = [];
  let update: LookBuild['update'];
  switch (look.skin) {
    case 'royal':
      update = royal(cat, parts);
      break;
    case 'cozy':
      update = cozy(cat, parts);
      break;
    case 'dreamer':
      update = dreamer(cat, parts);
      break;
    case 'strawberry':
      update = strawberry(cat, parts);
      break;
    case 'angel':
      update = angel(cat, parts);
      break;
    case 'celestial':
      update = celestial(cat, parts);
      break;
    case 'mystery':
      update = mystery(cat, parts);
      break;
    default:
      update = undefined;
  }
  const occupied = look.skin === 'mystery' ? (['head', 'neck', 'face'] as AccessorySlot[]) : (SKIN_OCCUPIES[look.skin as SkinId] ?? []);
  for (const [slot, id] of Object.entries(look.accessories ?? {}) as [AccessorySlot, AccessoryId][]) {
    if (!id || occupied.includes(slot)) continue;
    accessory(cat, id, parts);
  }
  return {
    update,
    dispose() {
      for (const p of parts) {
        p.removeFromParent();
        p.traverse((o) => {
          const m = o as THREE.Mesh;
          m.geometry?.dispose?.();
        });
      }
    },
  };
}
