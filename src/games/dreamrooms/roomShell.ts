/**
 * The room shell: floating floor slab, two cut-away back walls with
 * wallpaper, trims, windows with a painted view, doors and lights.
 */
import * as THREE from 'three';
import { ModelBuilder } from '../../three/builder';
import { SoftMaterial } from '../../three/softMaterial';
import { shadowMapSize } from '../../three/stage';
import { floorTexture, skyTexture, wallTexture } from './textures';
import { tint } from './items/kit';
import type { ResolvedRoom } from './roomDef';

export interface RoomShell {
  group: THREE.Group;
  lights: {
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
  };
  /** window panes brighten on completion */
  panes: SoftMaterial[];
  /** windowsill tops where the cat may sit: [x, y, z, rotY] */
  sills: [number, number, number, number][];
  /** another kind of light than indoors: strengths, and the sun's colour before and after */
  tone?: { hemi: number; key: number; fill: number; from: string; to: string };
}

/** soft daylight from the viewer's side, with one shadow */
export function roomLights(W: number, D: number): RoomShell['lights'] {
  const hemi = new THREE.HemisphereLight('#fff4fb', '#c9a8e0', 1.25);
  const key = new THREE.DirectionalLight('#fff1e0', 2.1);
  key.position.set(W * 0.5 + 6, 11, D * 0.5 + 9);
  key.target.position.set(W * 0.5, 0, D * 0.5);
  key.castShadow = true;
  const size = shadowMapSize();
  key.shadow.mapSize.set(size, size);
  const ext = Math.max(W, D) * 0.95;
  key.shadow.camera.left = -ext;
  key.shadow.camera.right = ext;
  key.shadow.camera.top = ext;
  key.shadow.camera.bottom = -ext;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 40;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  // on a small map one step is wider, so the same soft edge needs fewer of them
  key.shadow.radius = size > 1500 ? 4 : 2.5;
  const fill = new THREE.DirectionalLight('#d9c8ff', 0.55);
  fill.position.set(W + 6, 4, -2);
  fill.target.position.set(W * 0.5, 0, D * 0.5);
  return { hemi, key, fill };
}

const T = 0.16; // wall thickness

function texturedPlane(w: number, h: number, tex: THREE.Texture, rep: [number, number], rough = 0.85) {
  const t = tex.clone();
  t.needsUpdate = true;
  t.repeat.set(rep[0], rep[1]);
  // a fine grid of corners: the lamps paint their glow on it
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, Math.ceil(w / 0.28), Math.ceil(h / 0.28)), new SoftMaterial({ map: t, rough }));
  m.receiveShadow = true;
  return m;
}

export function buildShell(room: ResolvedRoom): RoomShell {
  const { W, D, H } = room;
  const th = room.def.theme;
  const group = new THREE.Group();
  group.name = 'shell';

  /* ---------- floor slab ---------- */
  const floor = texturedPlane(W, D, floorTexture(th.floor, th.floorColor, th.floorColor2), [W / 1.2, D / 1.2], th.floor === 'marble' || th.floor === 'tile' ? 0.42 : 0.85);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(W / 2, 0, D / 2);
  floor.name = 'floor';
  group.add(floor);

  const b = new ModelBuilder();
  const trim = th.trim;
  const base = th.base ?? tint(th.floorColor, -0.12);
  // slab body under the floor (rounded, slightly larger)
  b.box(W + T + 0.1, 0.34, D + T + 0.1, { x: W / 2 - T / 2, y: -0.18, z: D / 2 - T / 2, color: base, top: tint(base, 0.06), r: 0.12, finish: 'satin' });
  b.box(W + T + 0.22, 0.08, D + T + 0.22, { x: W / 2 - T / 2, y: -0.38, z: D / 2 - T / 2, color: tint(base, -0.1), r: 0.04, finish: 'satin' });
  // front lip trims
  b.box(W, 0.05, 0.06, { x: W / 2, y: -0.012, z: D + 0.02, color: trim, r: 0.02, finish: 'satin' });
  b.box(0.06, 0.05, D, { x: W + 0.02, y: -0.012, z: D / 2, color: trim, r: 0.02, finish: 'satin' });

  /* ---------- walls ---------- */
  // left wall (x = 0), right wall (z = 0); thickness and caps in trim colour
  b.box(T, H, D + T, { x: -T / 2, y: H / 2, z: D / 2 - T / 2, color: tint(th.wallColor, -0.1), r: 0.02 });
  b.box(W, H, T, { x: W / 2, y: H / 2, z: -T / 2, color: tint(th.wallRColor ?? th.wallColor, -0.1), r: 0.02 });
  b.box(T + 0.06, 0.08, D + T + 0.06, { x: -T / 2, y: H + 0.02, z: D / 2 - T / 2, color: trim, r: 0.03, finish: 'satin' });
  b.box(W + 0.06, 0.08, T + 0.06, { x: W / 2, y: H + 0.02, z: -T / 2, color: trim, r: 0.03, finish: 'satin' });
  // baseboards
  b.box(0.05, 0.14, D, { x: 0.025, y: 0.07, z: D / 2, color: trim, r: 0.015, finish: 'satin' });
  b.box(W, 0.14, 0.05, { x: W / 2, y: 0.07, z: 0.025, color: trim, r: 0.015, finish: 'satin' });
  // corner post
  b.box(0.1, H, 0.1, { x: 0.02, y: H / 2, z: 0.02, color: tint(trim, -0.04), r: 0.03, finish: 'satin' });

  // wallpaper planes
  const wl = texturedPlane(D, H, wallTexture(th.wall, th.wallColor, th.wallColor2), [D / 1.1, H / 1.1]);
  wl.rotation.y = Math.PI / 2;
  wl.position.set(0.001, H / 2, D / 2);
  wl.name = 'wallL';
  group.add(wl);
  const wr = texturedPlane(W, H, wallTexture(th.wallR ?? th.wall, th.wallRColor ?? th.wallColor, th.wallRColor2 ?? th.wallColor2), [W / 1.1, H / 1.1]);
  wr.position.set(W / 2, H / 2, 0.001);
  wr.name = 'wallR';
  group.add(wr);
  // chair rail / picture rail band for elegance
  b.box(0.035, 0.05, D, { x: 0.018, y: H * 0.33, z: D / 2, color: trim, r: 0.012, finish: 'satin' });
  b.box(W, 0.05, 0.035, { x: W / 2, y: H * 0.33, z: 0.018, color: trim, r: 0.012, finish: 'satin' });

  /* ---------- openings ---------- */
  const panes: SoftMaterial[] = [];
  const sills: [number, number, number, number][] = [];
  const sky = skyTexture(th.sky ?? 'day');
  for (const o of room.def.openings) {
    const isL = o.wall === 'L';
    // local frame: u along the wall, v up, n = wall normal (into the room)
    const place = (u: number, v: number, n: number): [number, number, number] => (isL ? [n, v, u] : [u, v, n]);
    const ry = isL ? Math.PI / 2 : 0;
    if (o.kind === 'door') {
      const w = o.w ?? 1.0;
      const h = o.h ?? 2.1;
      const [x, y, z] = place(o.at, h / 2, 0.03);
      b.box(w + 0.16, h + 0.08, 0.06, { x, y: y + 0.04, z, ry, color: trim, r: 0.02, finish: 'satin' });
      const [x2, , z2] = place(o.at, h / 2, 0.06);
      b.box(w - 0.04, h - 0.06, 0.04, { x: x2, y: h / 2, z: z2, ry, color: tint(trim, -0.08), r: 0.02, finish: 'satin' });
      for (const dv of [0.55, 1.45]) {
        const [x3, , z3] = place(o.at, 0, 0.085);
        b.box(w * 0.7, 0.6, 0.015, { x: x3, y: dv, z: z3, ry, color: tint(trim, 0.04), r: 0.02, finish: 'satin' });
      }
      const [x4, , z4] = place(o.at + w * 0.36 * (isL ? 1 : -1), 0, 0.1);
      b.sphere(0.04, { x: x4, y: 1.0, z: z4, color: '#e8b04e', finish: 'metal', seg: 10 });
      continue;
    }
    const w = o.w ?? (o.kind === 'round' ? 1.0 : 1.3);
    const h = o.h ?? (o.kind === 'round' ? 1.0 : 1.4);
    const y = o.y ?? 1.25;
    const cy = y + h / 2;
    // pane (with UVs, so not merged)
    const paneMat = new SoftMaterial({ map: sky, emissive: new THREE.Color('#ffffff'), emissiveMap: sky, emissiveIntensity: 0.25 });
    panes.push(paneMat);
    const geo = o.kind === 'round' ? new THREE.CircleGeometry(w / 2, 32) : o.kind === 'arch' ? archGeometry(w, h) : new THREE.PlaneGeometry(w, h);
    const pane = new THREE.Mesh(geo, paneMat);
    const [px, , pz] = place(o.at, 0, 0.012);
    pane.position.set(px, o.kind === 'arch' ? y : cy, pz);
    pane.rotation.y = ry;
    group.add(pane);
    // frame
    if (o.kind === 'round') {
      const [fx, , fz] = place(o.at, 0, 0.04);
      b.torus(w / 2 + 0.04, 0.06, { x: fx, y: cy, z: fz, ry, color: trim, finish: 'satin', seg: 32 });
      b.box(0.04, w, 0.03, { x: fx, y: cy, z: fz, ry, color: trim, r: 0.01 });
      b.box(w, 0.04, 0.03, { x: fx, y: cy, z: fz, ry, color: trim, r: 0.01 });
    } else {
      const fr = 0.08;
      const [fx, , fz] = place(o.at, 0, 0.04);
      const [lx, , lz] = place(o.at - w / 2 - fr / 2, 0, 0.04);
      const [rx, , rz] = place(o.at + w / 2 + fr / 2, 0, 0.04);
      const sideH = o.kind === 'arch' ? h - w / 2 : h;
      b.box(fr, sideH + fr, 0.07, { x: lx, y: y + sideH / 2, z: lz, ry, color: trim, r: 0.02, finish: 'satin' });
      b.box(fr, sideH + fr, 0.07, { x: rx, y: y + sideH / 2, z: rz, ry, color: trim, r: 0.02, finish: 'satin' });
      if (o.kind === 'arch') {
        const [ax, , az] = place(o.at, 0, 0.04);
        b.torus(w / 2 + fr / 2, fr / 2, { x: ax, y: y + sideH, z: az, ry, color: trim, finish: 'satin', arc: Math.PI, seg: 24 });
        b.box(0.035, h, 0.03, { x: fx, y: y + h / 2, z: fz, ry, color: trim, r: 0.01 });
      } else {
        b.box(w + fr * 2, fr, 0.07, { x: fx, y: y + h + fr / 2, z: fz, ry, color: trim, r: 0.02, finish: 'satin' });
        b.box(0.04, h, 0.03, { x: fx, y: cy, z: fz, ry, color: trim, r: 0.01 });
        b.box(w, 0.04, 0.03, { x: fx, y: cy, z: fz, ry, color: trim, r: 0.01 });
      }
      // sill — a favourite cat perch
      const [sx, , sz] = place(o.at, 0, 0.14);
      b.box(w + 0.3, 0.07, 0.28, { x: sx, y: y - 0.035, z: sz, ry, color: tint(trim, 0.03), r: 0.025, finish: 'satin' });
      const [cx, , cz] = place(o.at, 0, 0.16);
      sills.push([cx, y, cz, isL ? Math.PI / 2 : 0]);
    }
  }

  const shellMesh = b.build('shellParts');
  shellMesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.receiveShadow = true;
      m.castShadow = false;
    }
  });
  group.add(shellMesh);

  /* ---------- lights ---------- */
  const lights = roomLights(W, D);
  group.add(lights.hemi, lights.key, lights.key.target, lights.fill, lights.fill.target);

  return { group, lights, panes, sills };
}

function archGeometry(w: number, h: number) {
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  const g = new THREE.ShapeGeometry(s, 16);
  // normalise UVs to 0..1
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + r) / w, pos.getY(i) / h);
  return g;
}
