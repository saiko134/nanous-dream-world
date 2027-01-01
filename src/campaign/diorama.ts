/**
 * The stage on which the story happens: one place, whoever is in it, the light
 * of that moment and a camera that never cuts but always glides.
 */
import * as THREE from 'three';
import { Sparkles } from '../three/sparkles';
import { disposeObject } from '../three/builder';
import { useEnv } from '../three/env';
import { stage, shadowMapSize, type StageHandle } from '../three/stage';
import { clamp, damp } from '../core/util';
import { actor, type Actor, type Who } from './actors';
import { halo } from './kit';
import { SETS, type SetName, type Place } from './sets';
import { Painter } from './painter';

export interface View {
  /** what is in the middle */
  at: [number, number, number];
  /** so much has to fit in the picture */
  w: number;
  h: number;
  /** from how far above, and from which side (radians) */
  pitch?: number;
  yaw?: number;
}
export interface Mood {
  sky: string;
  ground: string;
  hemi: number;
  key: string;
  keyAt: [number, number, number];
  keyK: number;
  fill: string;
  fillK: number;
  env: number;
  lamp: string;
  lampK: number;
  lampFar: number;
}
export const MOODS = {
  night: { sky: '#7486d8', ground: '#2a2150', hemi: 1.2, key: '#9db0ff', keyAt: [-5, 9, 4], keyK: 0.95, fill: '#6a5ac8', fillK: 0.35, env: 0.16, lamp: '#ffb25e', lampK: 26, lampFar: 11 },
  day: { sky: '#fff4e0', ground: '#d0a888', hemi: 1.35, key: '#fff0cc', keyAt: [5, 10, 7], keyK: 2.3, fill: '#bfd8ff', fillK: 0.55, env: 0.5, lamp: '#ffc070', lampK: 0, lampFar: 10 },
  warm: { sky: '#ffdcae', ground: '#6e4a5c', hemi: 1.0, key: '#ffd49a', keyAt: [3, 9, 6], keyK: 1.5, fill: '#8d86d8', fillK: 0.4, env: 0.3, lamp: '#ffb562', lampK: 30, lampFar: 13 },
  dusk: { sky: '#ffc9b0', ground: '#6a4a80', hemi: 1.1, key: '#ffb98a', keyAt: [-7, 6, 5], keyK: 1.7, fill: '#9d8cf0', fillK: 0.5, env: 0.34, lamp: '#ffb562', lampK: 12, lampFar: 11 },
  /** bright and a little sugary, as only a dream is */
  droomlicht: { sky: '#ffe2f4', ground: '#8a5cc0', hemi: 1.75, key: '#fff0d2', keyAt: [-5, 9, 8], keyK: 2.5, fill: '#a9b4ff', fillK: 0.9, env: 0.5, lamp: '#ffc070', lampK: 0, lampFar: 10 },
  mist: { sky: '#dfe4f2', ground: '#9a9cb8', hemi: 1.5, key: '#eef0ff', keyAt: [2, 9, 6], keyK: 0.7, fill: '#c9cbe6', fillK: 0.4, env: 0.35, lamp: '#ffd9a0', lampK: 14, lampFar: 9 },
} satisfies Record<string, Mood>;
export type MoodName = keyof typeof MOODS;

const FOV = 30;
const TMP = new THREE.Vector3();

export class Diorama {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 0.5, 0.1, 260);
  place!: Place;
  name: SetName | null = null;
  actors = new Map<Who, Actor>();
  fx = new Sparkles(this.scene, ['bubble', 'petal', 'note']);
  lamp = new THREE.PointLight('#ffb25e', 0, 11, 1.7);
  lampGlow = halo('#ffb25e', 2.6, [0, 0, 0], 0);
  time = 0;
  size = { w: 400, h: 800 };
  /** how much of the bottom of the screen is taken by words (0 to 0.5) */
  skirt = 0.12;
  private skirtNow = 0.12;
  paused = false;
  /** everything that has to move along */
  ticks = new Set<(dt: number, t: number) => void>();
  private hemi = new THREE.HemisphereLight();
  private key = new THREE.DirectionalLight();
  private fill = new THREE.DirectionalLight();
  private want: View = { at: [0, 1.5, 0], w: 6, h: 6 };
  private now = { at: new THREE.Vector3(0, 1.5, 0), w: 6, h: 6, pitch: 0.16, yaw: 0 };
  private glide = 3;
  private shake = 0;
  private handle: StageHandle;
  private clock = 0;
  /** what always hangs here: the lights and the sparkles */
  private base: THREE.Object3D[] = [];
  skyMesh: THREE.Mesh | null = null;
  private painter: Painter | null = null;

  constructor(readonly host: HTMLElement) {
    this.scene.add(this.hemi, this.key, this.key.target, this.fill, this.lamp, this.lampGlow);
    this.key.castShadow = true;
    const s = shadowMapSize(2048);
    this.key.shadow.mapSize.set(s, s);
    this.key.shadow.bias = -0.0008;
    this.key.shadow.normalBias = 0.03;
    this.key.shadow.radius = 4;
    const cam = this.key.shadow.camera;
    cam.left = cam.bottom = -9;
    cam.right = cam.top = 9;
    cam.near = 0.5;
    cam.far = 46;
    this.base = [...this.scene.children];
    this.handle = stage.attach(host, {
      scene: this.scene,
      camera: this.camera,
      update: (dt, t) => this.step(dt, t),
      resize: (w, h) => {
        this.size = { w, h };
        this.frame(0);
        this.painter?.resize(w, h);
      },
      maxPixelRatio: 2,
    });
    // while a room of its own is on the stage the clock here simply goes on
    let last = performance.now();
    this.clock = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (this.paused || stage.isActive(this.handle)) return;
      this.time += dt;
      for (const f of [...this.ticks]) f(dt, this.time);
    }, 50);
  }

  /** builds a place; the same one stays as it is */
  go(name: SetName, mood?: MoodName): Place {
    if (this.name === name && !mood) return this.place;
    if (this.name !== name) {
      if (this.place) {
        this.scene.remove(this.place.group);
        disposeObject(this.place.group);
      }
      if (this.skyMesh) {
        this.scene.remove(this.skyMesh);
        ((this.skyMesh.material as THREE.MeshBasicMaterial).map as THREE.Texture).dispose();
      }
      this.name = name;
      this.place = SETS[name]();
      this.scene.add(this.place.group);
      this.skyMesh = this.place.sky ?? null;
      if (this.skyMesh) {
        (this.skyMesh.material as THREE.Material & { fog: boolean }).fog = false;
        this.scene.add(this.skyMesh);
      }
    }
    this.light(MOODS[mood ?? this.place.mood]);
    if (this.place.low) this.scene.background = new THREE.Color(this.place.low);
    this.setLamp(this.place.lamp ?? null);
    this.look(this.place.view, true);
    return this.place;
  }
  light(m: Mood) {
    // what nobody built is the colour of the dark, never a hole
    this.scene.background = new THREE.Color(m.ground).lerp(new THREE.Color('#1a1442'), 0.55);
    this.hemi.color.set(m.sky);
    this.hemi.groundColor.set(m.ground);
    this.hemi.intensity = m.hemi;
    this.key.color.set(m.key);
    this.key.intensity = m.keyK;
    this.key.userData.at = new THREE.Vector3(...m.keyAt);
    this.fill.color.set(m.fill);
    this.fill.intensity = m.fillK;
    this.fill.position.set(-5, 4, 6);
    this.lamp.color.set(m.lamp);
    this.lamp.distance = m.lampFar;
    this.lampK = m.lampK;
    useEnv(this.scene, m.env);
    (this.scene as unknown as { environmentIntensity: number }).environmentIntensity = m.env;
  }
  lampK = 0;
  /** where the one warm light is; null: nowhere */
  setLamp(at: [number, number, number] | null, glow = 1) {
    this.lamp.visible = true;
    this.lamp.intensity = at ? this.lampK : 0;
    if (at) this.lamp.position.set(...at);
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = at && this.lampK ? 0.34 * glow : 0;
    this.lampGlow.position.copy(this.lamp.position);
  }

  cast(who: Who, at: [number, number, number], ry = 0, sharp = false): Actor {
    let a = this.actors.get(who);
    if (!a) {
      a = actor(who, sharp);
      this.actors.set(who, a);
      this.scene.add(a.root);
    }
    a.root.visible = true;
    a.root.position.set(...at);
    a.root.rotation.y = ry;
    return a;
  }
  out(who?: Who) {
    for (const [k, a] of [...this.actors]) {
      if (who && k !== who) continue;
      this.scene.remove(a.root);
      a.dispose();
      this.actors.delete(k);
    }
  }

  /** everything that somebody left behind on the stage */
  sweep() {
    const mine = new Set<THREE.Object3D>([...this.base, this.place?.group, this.skyMesh, ...[...this.actors.values()].map((a) => a.root)].filter((o) => !!o) as THREE.Object3D[]);
    for (const o of [...this.scene.children]) if (!mine.has(o)) this.scene.remove(o);
  }

  /** `cut`: be there at once */
  look(v: View, cut = false, glide = 3) {
    this.want = v;
    this.glide = glide;
    if (cut) {
      this.now.at.set(...v.at);
      this.now.w = v.w;
      this.now.h = v.h;
      this.now.pitch = v.pitch ?? 0.16;
      this.now.yaw = v.yaw ?? 0;
      this.skirtNow = this.skirt;
      this.frame(0);
    }
  }
  get view() {
    return this.want;
  }
  bump(k = 0.2) {
    this.shake = Math.max(this.shake, k);
  }

  private frame(dt: number) {
    const { now, want, camera } = this;
    const g = this.glide;
    if (dt) {
      now.at.x = damp(now.at.x, want.at[0], g, dt);
      now.at.y = damp(now.at.y, want.at[1], g, dt);
      now.at.z = damp(now.at.z, want.at[2], g, dt);
      now.w = damp(now.w, want.w, g, dt);
      now.h = damp(now.h, want.h, g, dt);
      now.pitch = damp(now.pitch, want.pitch ?? 0.16, g, dt);
      now.yaw = damp(now.yaw, want.yaw ?? 0, g, dt);
      this.skirtNow = damp(this.skirtNow, this.skirt, 4, dt);
      this.shake = Math.max(0, this.shake - dt * 0.9);
    }
    const aspect = this.size.w / this.size.h;
    const k = Math.tan((FOV / 2) * (Math.PI / 180));
    // what is covered by words does not count
    const free = 1 - this.skirtNow;
    const d = Math.max(now.h / 2 / (k * free), now.w / 2 / (k * aspect));
    const cy = Math.cos(now.pitch);
    TMP.set(Math.sin(now.yaw) * cy, Math.sin(now.pitch), Math.cos(now.yaw) * cy).multiplyScalar(d);
    camera.position.copy(now.at).add(TMP);
    if (this.shake > 0) camera.position.add(TMP.set(Math.sin(this.time * 61), Math.cos(this.time * 53), 0).multiplyScalar(this.shake * 0.25));
    camera.lookAt(now.at);
    camera.setViewOffset(this.size.w, this.size.h, 0, (this.skirtNow * this.size.h) / 2, this.size.w, this.size.h);
    // the shadows follow what you look at
    const at = this.key.userData.at as THREE.Vector3 | undefined;
    if (at) {
      this.key.target.position.set(now.at.x, 0, now.at.z);
      this.key.position.copy(at).multiplyScalar(1.7).add(this.key.target.position);
    }
    if (this.skyMesh) {
      const far = 130;
      const o = this.skyMesh;
      o.position.copy(camera.position).add(TMP.set(-Math.sin(now.yaw) * far, 0, -Math.cos(now.yaw) * far));
      o.position.y += Math.sin(-now.pitch * 0.3) * far * 0.2;
      o.rotation.y = now.yaw;
      const hh = 2 * k * far * 1.34;
      o.scale.set(Math.max(hh, hh * aspect * 1.1), hh, 1);
    }
  }

  private step(dt: number, t: number) {
    if (this.paused) return;
    this.time += dt;
    for (const f of [...this.ticks]) f(dt, this.time);
    for (const a of this.actors.values()) if (a.root.visible) a.update(dt, this.time);
    this.place?.update?.(dt, this.time);
    this.lamp.intensity = this.lamp.intensity > 0 ? this.lampK * (1 + Math.sin(t * 9) * 0.02 + Math.sin(t * 23) * 0.015) : 0;
    this.fx.update(dt);
    this.frame(dt);
    this.painter?.update(stage.renderer!, this.scene, this.camera, dt);
  }

  /** everything you see becomes a painting that moves a little */
  paint(on: boolean) {
    const h = this.handle.opts;
    if (on && !this.painter) {
      this.painter = new Painter();
      this.painter.resize(this.size.w, this.size.h);
      h.scene = this.painter.scene;
      h.camera = this.painter.camera;
    } else if (!on && this.painter) {
      this.painter.dispose();
      this.painter = null;
      h.scene = this.scene;
      h.camera = this.camera;
    }
  }

  /* ---------------- pointing at things ---------------- */
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private aim(x: number, y: number) {
    const r = this.host.getBoundingClientRect();
    this.ndc.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
    this.ray.setFromCamera(this.ndc, this.camera);
    return this.ray;
  }
  /** where a finger touches the ground */
  ground(x: number, y: number, height = 0): THREE.Vector3 | null {
    this.plane.set(TMP.set(0, 1, 0), -height);
    return this.aim(x, y).ray.intersectPlane(this.plane, new THREE.Vector3());
  }
  /** where a finger is on a wall that faces you */
  wall(x: number, y: number, z = 0): THREE.Vector3 | null {
    this.plane.set(TMP.set(0, 0, 1), -z);
    return this.aim(x, y).ray.intersectPlane(this.plane, new THREE.Vector3());
  }
  /** where something is on the screen, in pixels of the stage */
  spot(p: THREE.Vector3): { x: number; y: number } {
    const q = p.clone().project(this.camera);
    return { x: ((q.x + 1) / 2) * this.size.w, y: ((1 - q.y) / 2) * this.size.h };
  }
  /** a place in the sky, measured on the painting of it (0 to 1, from the top left) */
  sky(x: number, y: number): THREE.Vector3 {
    const o = this.skyMesh;
    return o ? o.localToWorld(new THREE.Vector3(x - 0.5, 0.5 - y, 0)) : new THREE.Vector3(0, 20, -60);
  }
  /** how many pixels a piece of one is at that place */
  scaleAt(p: THREE.Vector3) {
    const d = p.distanceTo(this.camera.position);
    return this.size.h / (2 * Math.tan((FOV / 2) * (Math.PI / 180)) * d);
  }
  get halfWidth() {
    const k = Math.tan((FOV / 2) * (Math.PI / 180));
    return this.camera.position.distanceTo(this.now.at) * k * (this.size.w / this.size.h);
  }
  get center() {
    return this.now.at;
  }

  activate() {
    stage.activate(this.handle);
  }
  dispose() {
    clearInterval(this.clock);
    this.paint(false);
    this.fx.clear();
    this.ticks.clear();
    this.out();
    if (this.place) disposeObject(this.place.group);
    stage.detach(this.handle);
  }
}

/** moves something by itself; returns how far it is (0 to 1) */
export function tween(d: Diorama, seconds: number, f: (k: number) => void): Promise<void> {
  return new Promise((done) => {
    let t = 0;
    const tick = (dt: number) => {
      t += dt;
      const k = clamp(t / seconds, 0, 1);
      f(k);
      if (k >= 1) {
        d.ticks.delete(tick);
        done();
      }
    };
    d.ticks.add(tick);
  });
}
/** a cat walks somewhere by itself */
export function walkTo(d: Diorama, who: Who, to: [number, number, number], speed = 2.4): Promise<void> {
  const a = d.actors.get(who);
  if (!a) return Promise.resolve();
  const from = a.root.position.clone();
  const end = new THREE.Vector3(...to);
  const dist = from.distanceTo(end);
  if (dist < 0.05) return Promise.resolve();
  a.pose('stand', 0.25);
  const ry = Math.atan2(end.x - from.x, end.z - from.z);
  return tween(d, dist / speed, (k) => {
    a.root.position.lerpVectors(from, end, k);
    a.root.rotation.y = damp(a.root.rotation.y, a.root.rotation.y + turn(a.root.rotation.y, ry), 0.14, 1);
    if (a.cat) a.cat.walkAmount = k < 1 ? 1 : 0;
  });
}
export const turn = (from: number, to: number) => {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
