/** Puts a world of Dudley Golf together: the land, what is on it, and everything around it. */
import * as THREE from 'three';
import { mulberry32 } from '../../core/util';
import { ModelBuilder } from '../../three/builder';
import { SoftMaterial } from '../../three/softMaterial';
import { DEEP, canvas, dome, edgeTube, groundMesh, landMesh, mix, places, shaded, texture } from './kit';
import { HOLE, SIZES, type Course } from './physics';
import type { Site, Theme } from './theme';

/** Dudley's basket, sunk into the land */
function basket(c: Course, [dark, light, soft]: [string, string, string]) {
  const [x, z] = c.def.hole;
  const y = c.height(x, z);
  const g = new THREE.Group();
  const b = new ModelBuilder();
  const N = 22;
  // woven walls: rows of little bows, one over and one under
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < N; i++) {
      const a = ((i + (r % 2) * 0.5) / N) * Math.PI * 2;
      b.sphere(0.062, { x: Math.cos(a) * (HOLE + 0.02), y: -0.06 - r * 0.1, z: Math.sin(a) * (HOLE + 0.02), sx: 0.7, sy: 0.85, color: r % 2 ? dark : mix(dark, light, 0.4), top: r % 2 ? mix(dark, light, 0.5) : light, finish: 'satin', seg: 8 });
    }
  b.cyl(HOLE, HOLE, 0.06, { y: -DEEP + 0.03, color: mix(soft, '#3a1060', 0.3), finish: 'fabric', seg: 28 });
  b.sphere(HOLE * 0.94, { y: -DEEP + 0.05, sy: 0.2, color: soft, top: mix(soft, '#ffffff', 0.4), finish: 'fabric', seg: 24 });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    b.sphere(0.064, { x: Math.cos(a) * (HOLE + 0.045), y: 0.02, z: Math.sin(a) * (HOLE + 0.045), sx: 1.15, sz: 0.85, ry: -a + 0.7, sy: 0.85, color: mix(dark, light, 0.3), top: mix(light, '#ffffff', 0.35), finish: 'satin', seg: 10 });
  }
  g.add(b.build('basket'));
  g.position.set(x, y, z);
  return g;
}
function flag(n: number, colour: string) {
  const g = new THREE.Group();
  const b = new ModelBuilder();
  b.cyl(0.022, 0.014, 1.75, { y: 0.87, color: '#b9c2d8', top: '#f4f7ff', finish: 'metal', seg: 10 });
  b.sphere(0.085, { y: 1.78, color: '#ffd04a', top: '#fff0a8', finish: 'gloss', seg: 16 });
  g.add(b.build('pin'));
  const [cv, c2] = canvas(256, 160);
  c2.fillStyle = colour;
  c2.fillRect(0, 0, 256, 160);
  c2.strokeStyle = 'rgba(255,255,255,0.9)';
  c2.lineWidth = 6;
  c2.setLineDash([15, 11]);
  c2.beginPath();
  c2.moveTo(12, 14);
  c2.lineTo(226, 78);
  c2.lineTo(12, 146);
  c2.stroke();
  c2.fillStyle = '#fff';
  c2.font = '900 88px "Baloo 2", system-ui, sans-serif';
  c2.textAlign = 'center';
  c2.textBaseline = 'middle';
  c2.fillText(String(n), 78, 86);
  const geo = new THREE.PlaneGeometry(0.92, 0.6, 14, 6);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) + 0.46) / 0.92;
    p.setXYZ(i, u * 0.92, p.getY(i) * (1 - u * 0.96), 0);
  }
  const cloth = new THREE.Mesh(geo, new SoftMaterial({ map: texture(cv, false), rough: 0.9, side: THREE.DoubleSide, emissive: new THREE.Color(colour), emissiveIntensity: 0.18 }));
  cloth.position.set(0.015, 1.4, 0);
  cloth.castShadow = true;
  g.add(cloth);
  const rest = p.array.slice() as Float32Array;
  return {
    group: g,
    wave(t: number) {
      for (let i = 0; i < p.count; i++) {
        const u = rest[i * 3] / 0.92;
        p.setZ(i, Math.sin(u * 5 - t * 3.4) * 0.07 * u);
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}
/** the golden toy fish */
function goldfish() {
  const f = new ModelBuilder();
  f.sphere(0.2, { sx: 1.45, sz: 0.62, color: '#f5a81c', top: '#ffe06a', finish: 'gloss', seg: 20 });
  for (const s of [-1, 1]) {
    f.sphere(0.13, { x: -0.36, y: s * 0.09, rz: -s * 0.75, sx: 1.25, sz: 0.3, sy: 0.6, color: '#ff8f2c', top: '#ffc24a', finish: 'gloss', seg: 12 });
    f.sphere(0.036, { x: 0.17, y: 0.05, z: s * 0.1, color: '#3a1d52', finish: 'gloss', seg: 8 });
    f.sphere(0.013, { x: 0.182, y: 0.064, z: s * 0.13, color: '#ffffff', finish: 'glow', seg: 6 });
  }
  f.sphere(0.09, { y: 0.19, x: -0.03, sx: 1.3, sz: 0.3, rz: -0.3, color: '#ff8f2c', top: '#ffc24a', finish: 'gloss', seg: 12 });
  const g = f.build('fish');
  g.scale.setScalar(1.3);
  g.traverse((o) => (o.castShadow = true));
  return g;
}

/** the wind: stripes that fly over the land, always in the direction it blows */
function wind(c: Course, r: { at: readonly [number, number]; w: number; d: number; angle: number; push: number }, color: string, time: { value: number }) {
  const N = Math.round(r.w * r.d * 2.4) + 4;
  const rnd = mulberry32(N);
  const pos: number[] = [];
  const k: number[] = [];
  const idx: number[] = [];
  const fx = Math.cos(r.angle);
  const fz = -Math.sin(r.angle);
  for (let i = 0; i < N; i++) {
    const side = ((i + 0.5) / N - 0.5) * r.w * 0.94;
    const [off, fast, long, high] = [rnd(), 0.75 + rnd() * 0.5, 0.5 + rnd() * 0.55, 0.1 + rnd() * 0.34];
    for (let j = 0; j <= 8; j++)
      for (const s of [-1, 1]) {
        pos.push(j / 8, s, side);
        k.push(off, fast, long, high);
      }
    for (let j = 0; j < 8; j++) {
      const a = i * 18 + j * 2;
      idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('k', new THREE.Float32BufferAttribute(k, 4));
  g.setIndex(idx);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { t: time, tint: { value: new THREE.Color(color) } },
      vertexShader: `uniform float t; attribute vec4 k; varying float vA; varying float vS;
void main(){ float u=fract(k.x+t*k.y*${(0.16 + r.push * 0.05).toFixed(3)}); float head=mix(-.5,.5,u)*${(r.d + 0.6).toFixed(2)}; float s=head-position.x*k.z; float w=.026*position.y*(1.-position.x*.75);
 float curl=sin(s*3.+k.x*20.+t*2.)*.07; vec2 f=vec2(${fx.toFixed(4)},${fz.toFixed(4)}); vec2 n=vec2(-f.y,f.x); vec2 p=vec2(${r.at[0].toFixed(3)},${r.at[1].toFixed(3)})+f*s+n*(position.z+curl+w);
 vA=(1.-position.x)*smoothstep(0.,.15,u)*smoothstep(1.,.85,u); vS=position.y; gl_Position=projectionMatrix*viewMatrix*vec4(p.x,${c.height(...(r.at as [number, number])).toFixed(3)}+k.w,p.y,1.); }`,
      fragmentShader: `uniform vec3 tint; varying float vA; varying float vS; void main(){ gl_FragColor=vec4(tint,vA*.85*(1.-vS*vS*.5));
#include <colorspace_fragment>
}`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  return m;
}

export interface World {
  group: THREE.Group;
  buttons: THREE.Object3D[];
  spools: THREE.Object3D[];
  movers: THREE.Object3D[];
  outs: THREE.Object3D[];
  pins: THREE.Object3D[];
  jumps: THREE.Object3D[];
  discs: THREE.Object3D[];
  bars: THREE.Object3D[];
  plate: THREE.Object3D | null;
  fish: THREE.Group;
  flag: ReturnType<typeof flag>;
  tick: (t: number, dt: number) => void;
}

export function makeWorld(c: Course, look: Theme, n: number): World {
  const { def } = c;
  const group = new THREE.Group();
  const time = { value: 0 };
  const ticks: ((t: number, dt: number) => void)[] = [];
  const room = places(c, n * 97 + 5, [[def.cat[0], def.cat[1], 1.0]]);
  const add: Site['add'] = (o, x = 0, y = 0, z = 0, turn = 0, size = 1) => {
    o.position.set(x, y, z);
    if (turn) o.rotation.y = turn;
    if (size !== 1) o.scale.setScalar(size);
    group.add(o);
    return o;
  };
  const site: Site = {
    c,
    group,
    time,
    tick: (f) => void ticks.push(f),
    add,
    take: room.take,
    rnd: mulberry32(n * 31 + 2),
    scatter(count, r, make, o = {}) {
      const out: THREE.Object3D[] = [];
      for (let i = 0; i < count; i++) {
        const at = room.spot(r, o.gap, o.far);
        if (!at) continue;
        const g = make(i);
        add(g, at[0], o.y ?? look.ground.y, at[1], o.turn === false ? 0 : (room.rnd() - 0.5) * 1.4);
        out.push(g);
      }
      return out;
    },
  };
  group.add(dome(look.sky.top, look.sky.horizon, look.sky.glsl ?? '', time));
  look.build(site);
  group.add(groundMesh(c, look.ground, look.sky.horizon, time), ...landMesh(c, look.land), edgeTube(c, look.rim), basket(c, look.basket ?? ['#b9743a', '#f2bd78', '#ff7fb2']));

  // where you start: a little round patch
  const t = new ModelBuilder();
  t.cyl(0.4, 0.4, 0.016, { color: look.tee[0], finish: 'fabric', seg: 32 });
  for (let i = 0; i < 16; i++) t.capsule(0.014, 0.06, { x: Math.cos(i * 0.3927) * 0.33, y: 0.012, z: Math.sin(i * 0.3927) * 0.33, ry: -i * 0.3927 + Math.PI / 2, rz: Math.PI / 2, color: look.tee[1], finish: 'fabric' });
  const tee = t.build('tee');
  tee.traverse((o) => (o.castShadow = false));
  add(tee, def.tee[0], c.height(def.tee[0], def.tee[1]) + 0.006, def.tee[1]);

  const stand = (x: number, z: number, o: THREE.Object3D) => {
    const g = new THREE.Group();
    g.add(o);
    return add(g, x, c.height(x, z), z);
  };
  const buttons = (def.buttons ?? []).map(([x, z, r = SIZES.button], i) => stand(x, z, look.button!(r, i, site)));
  const spools = (def.spools ?? []).map(([x, z, r = SIZES.spool], i) => stand(x, z, look.spool!(r, i, site)));
  const movers = (def.movers ?? []).map((m, i) => add(new THREE.Group().add(look.mover!(m, i, site))));
  for (const r of def.ribbons ?? []) {
    const [cv, g] = canvas(128, 128);
    look.ribbon!(g);
    const tex = texture(cv);
    tex.repeat.set(1, Math.max(1, Math.round(r.d / 0.66)));
    const geo = new THREE.PlaneGeometry(r.w, r.d, 4, 30);
    const p = geo.attributes.position;
    const fx = Math.cos(r.angle);
    const fz = -Math.sin(r.angle);
    for (let i = 0; i < p.count; i++) {
      const side = p.getX(i);
      const long = p.getY(i);
      const x = r.at[0] + fx * long - fz * side;
      const z = r.at[1] + fz * long + fx * side;
      p.setXYZ(i, x, c.height(x, z) + 0.016, z);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new SoftMaterial({ map: tex, rough: 0.35, rim: 0.2, side: THREE.DoubleSide, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.28 }));
    m.receiveShadow = true;
    group.add(m);
    ticks.push((now) => (tex.offset.y = -((now * 2.4) % 1)));
  }
  const outs = (def.thimbles ?? []).map((p, i) => {
    const k = look.portal!(i, site);
    add(k.in, p.in[0], c.height(p.in[0], p.in[1]), p.in[1]);
    const g = new THREE.Group().add(k.out);
    return add(g, p.out[0], c.height(p.out[0], p.out[1]), p.out[1], p.angle);
  });
  const pins = (def.pins ?? []).map(([x, z, r = SIZES.pin], i) => stand(x, z, look.pin!(r, i, site)));
  const jumps = (def.jumps ?? []).map((j, i) => stand(j.at[0], j.at[1], look.jump!(j.r, i, site)));
  const discs = (def.discs ?? []).map((d, i) => add(shaded(look.disc!(d.r, i, site), false), d.at[0], c.height(...(d.at as [number, number])) + 0.012, d.at[1]));
  for (const r of def.wind ?? []) group.add(wind(c, r, look.wind ?? '#ffffff', time));
  const bars = (def.gate?.bars ?? []).map(([p, q]) => {
    const g = new THREE.Group().add(look.gate!(Math.hypot(q[0] - p[0], q[1] - p[1]), site));
    const [x, z] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    return add(g, x, c.height(x, z), z, -Math.atan2(q[1] - p[1], q[0] - p[0]));
  });
  const plate = def.gate ? stand(def.gate.key[0], def.gate.key[1], look.plate!(site)) : null;
  const fish = add(goldfish(), def.fish[0], 0, def.fish[1]);
  const fl = flag(n, look.flag);
  add(fl.group, def.hole[0], c.height(def.hole[0], def.hole[1]) - DEEP + 0.05, def.hole[1]);
  add(shaded(look.seat(site)), def.cat[0], 0, def.cat[1]);
  return {
    group,
    buttons,
    spools,
    movers,
    outs,
    pins,
    jumps,
    discs,
    bars,
    plate,
    fish,
    flag: fl,
    tick(now, dt) {
      time.value = now;
      for (const f of ticks) f(now, dt);
    },
  };
}

/** the ball: wound wool */
export function makeBall(r: number, colour: string) {
  const [c, g] = canvas(512, 256);
  // deeper, but still the same colour (yellow goes to orange, not to green)
  const hsl = { h: 0, s: 0, l: 0 };
  new THREE.Color(colour).getHSL(hsl);
  const deep = (k: number) => '#' + new THREE.Color().setHSL(hsl.h - (hsl.h > 0.07 && hsl.h < 0.2 ? 0.045 * (1 - k) * 2 : 0), Math.min(1, hsl.s * 1.05), hsl.l * k).getHexString();
  g.fillStyle = deep(0.6);
  g.fillRect(0, 0, 512, 256);
  const rnd = mulberry32(3);
  for (let k = 0; k < 9; k++) {
    const a = (k * 2.4) % Math.PI;
    const ox = rnd() * 512;
    const oy = rnd() * 256;
    for (let i = -9; i <= 9; i++)
      for (const [w, col] of [[8.5, deep(0.46)], [6, deep(0.98 - (k % 3) * 0.07)], [1.6, mix(colour, '#ffffff', 0.35)]] as const) {
        g.strokeStyle = col;
        g.lineWidth = w;
        for (const wrap of [-512, 0, 512]) {
          g.beginPath();
          const px = ox + wrap - Math.sin(a) * i * 8.5;
          const py = oy + Math.cos(a) * i * 8.5;
          g.moveTo(px - Math.cos(a) * 95, py - Math.sin(a) * 95);
          g.quadraticCurveTo(px - Math.sin(a) * 22, py + Math.cos(a) * 22, px + Math.cos(a) * 95, py + Math.sin(a) * 95);
          g.stroke();
        }
      }
  }
  const map = texture(c);
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 22), new SoftMaterial({ map, color: '#dcdcdc', rough: 0.95, rim: 0, emissive: new THREE.Color('#ffffff'), emissiveMap: map, emissiveIntensity: 0.1 }));
  m.castShadow = true;
  return m;
}

/** the paw that hits the ball: points to +x, its front at 0 */
export function makePaw() {
  const b = new ModelBuilder();
  const fur = { color: '#1d1828', top: '#4b4260', finish: 'fabric' } as const;
  b.capsule(0.2, 4.6, { x: -2.72, y: 0.3, rz: Math.PI / 2 - 0.1, ...fur });
  b.sphere(0.29, { x: -0.25, y: 0.02, sx: 1.05, sy: 0.84, ...fur, seg: 22 });
  for (const z of [-0.19, 0, 0.19]) b.sphere(0.125, { x: -0.07 - Math.abs(z) * 0.28, y: 0, z, sx: 1.15, ...fur, seg: 14 });
  for (const z of [-0.095, 0.095]) b.capsule(0.012, 0.1, { x: 0.01, y: 0.06, z, rz: Math.PI / 2, color: '#0e0a16' });
  // the pink beans just show
  for (const z of [-0.19, 0, 0.19]) b.sphere(0.06, { x: 0.035 - Math.abs(z) * 0.28, y: -0.045, z, color: '#ff8fb0', top: '#ffc0d2', finish: 'satin', seg: 10 });
  const g = b.build('paw');
  g.traverse((o) => (o.castShadow = true));
  return g;
}
