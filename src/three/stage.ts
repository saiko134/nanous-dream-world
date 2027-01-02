/**
 * One shared live WebGL renderer for the whole app. Screens "attach" a scene
 * + camera to a DOM container; the canvas moves to the top-most attachment.
 * This keeps the app on a single GPU context (mobile browsers limit them),
 * while every screen still gets a real-time 3D view.
 *
 * A second, small renderer produces still snapshots (cat portraits, room
 * thumbnails) as data URLs for avatars, lists and cards.
 */
import * as THREE from 'three';
import { applyEnv } from './env';
import { Pace, power } from '../core/power';
import { calm, onWake, quiet } from '../core/rest';

export interface StageOptions {
  scene: THREE.Scene;
  camera: THREE.Camera;
  update?: (dt: number, t: number) => void;
  resize?: (w: number, h: number) => void;
  /** pixel-ratio cap (lower for heavy scenes) */
  maxPixelRatio?: number;
  /** called when this stage becomes inactive / active */
  onActive?: (active: boolean) => void;
  clearColor?: THREE.ColorRepresentation | null;
  /** extra passes after the main render (overlays drawn on top, inset views) */
  afterRender?: (renderer: THREE.WebGLRenderer, w: number, h: number) => void;
  /** redraw the shadows only every n-th frame (calm scenes) */
  shadowEvery?: number;
  /** nothing here needs quick eyes: a slow phone may draw it at half speed */
  calm?: boolean;
  /** a little extra next to a game: on a phone that cannot keep up it moves at half speed, so the game itself stays smooth */
  aside?: boolean;
  /** a short show with a lot of light: when a phone cannot keep up only this gets softer, and nothing is remembered about the phone */
  heavy?: boolean;
  /** prepare the shaders in the background instead of freezing the first frame */
  warmUp?: boolean;
  /** other scenes drawn on top of this one, to prepare as well */
  warmScenes?: [THREE.Scene, THREE.Camera][];
}

export interface StageHandle {
  id: number;
  container: HTMLElement;
  opts: StageOptions;
  size: { w: number; h: number };
  /** nobody can see it properly: keep the last picture and draw nothing */
  paused: boolean;
  /** needs at least one new picture, even when paused */
  dirty: boolean;
  ready: boolean;
}

/** a frame slower than this (about 48 per second) counts as "too slow" */
const SLOW_MS = 21;
const WINDOW = 40;

class StageRenderer {
  renderer: THREE.WebGLRenderer | null = null;
  private stack: StageHandle[] = [];
  private nextId = 1;
  private raf = 0;
  /** nothing to draw: look again in a moment (a phone that is woken sixty times a second never sleeps) */
  private nap = 0;
  private speed = 60;
  private last = 0;
  private elapsed = 0;
  private ro: ResizeObserver | null = null;
  private current: StageHandle | null = null;
  /** frames per second (smoothed) — handy for the dev overlay */
  fps = 60;
  private frame = 0;
  private pace = new Pace();
  private settle = 60;
  private count = 0;
  private sum = 0;
  private late = 0;
  private halved = false;
  /** sharpness of the heavy shows, on top of what the phone can handle */
  private lean = 1;
  private leanDone = false;
  private trial: { scale: number; avg: number } | null = null;
  /** fewer dots did not help */
  private sharp = false;
  private locked = false;

  private ensure() {
    if (this.renderer) return this.renderer;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    // (the soft kind turns itself into this one at the first picture, and then every shader is made all over again)
    r.shadowMap.type = THREE.PCFShadowMap;
    r.setClearColor(0x000000, 0);
    r.domElement.style.width = '100%';
    r.domElement.style.height = '100%';
    r.domElement.style.display = 'block';
    r.domElement.style.touchAction = 'none';
    r.domElement.className = 'stage-canvas';
    // reading shader logs makes the browser wait for the graphics chip
    r.debug.checkShaderErrors = import.meta.env.DEV;
    this.renderer = r;
    this.ro = new ResizeObserver(() => this.resize());
    onWake(() => this.kick());
    return r;
  }

  /** `background`: prepare the scene without taking the picture away from the current one. */
  attach(container: HTMLElement, opts: StageOptions, background = false): StageHandle {
    const r = this.ensure();
    const h: StageHandle = { id: this.nextId++, container, opts, size: { w: 1, h: 1 }, paused: false, dirty: true, ready: !opts.warmUp };
    if (background) this.stack.unshift(h);
    else this.stack.push(h);
    if (opts.warmUp) {
      const done = () => {
        h.ready = true;
      };
      const all = [[opts.scene, opts.camera] as const, ...(opts.warmScenes ?? [])];
      Promise.all(
        all.map(([s, c]) => {
          applyEnv(r, s);
          return r.compileAsync(s, c);
        }),
      ).then(done, done);
      setTimeout(done, 1500);
    }
    this.activateTop();
    return h;
  }

  setPaused(h: StageHandle, paused: boolean) {
    if (h.paused && !paused) h.dirty = true;
    h.paused = paused;
    if (!paused) this.kick();
  }

  /** Bring a still-mounted stage to the front (e.g. when its tab is shown). */
  activate(h: StageHandle) {
    const i = this.stack.indexOf(h);
    if (i < 0) return;
    this.stack.splice(i, 1);
    this.stack.push(h);
    this.activateTop();
  }

  detach(h: StageHandle) {
    const i = this.stack.indexOf(h);
    if (i < 0) return;
    this.stack.splice(i, 1);
    if (this.current === h) {
      h.opts.onActive?.(false);
      this.current = null;
    }
    this.activateTop();
  }

  isActive(h: StageHandle) {
    return this.current === h;
  }

  private activateTop() {
    const top = this.stack[this.stack.length - 1] ?? null;
    if (top === this.current) return;
    const r = this.renderer!;
    if (this.current) {
      this.ro?.unobserve(this.current.container);
      this.current.opts.onActive?.(false);
    }
    this.current = top;
    if (!top) {
      r.domElement.remove();
      cancelAnimationFrame(this.raf);
      clearTimeout(this.nap);
      this.raf = this.nap = 0;
      return;
    }
    applyEnv(r, top.opts.scene);
    top.dirty = true;
    this.settle = 45;
    this.count = this.sum = this.late = 0;
    this.trial = null;
    this.halved = false;
    this.leanDone = false;
    r.setClearColor(0x000000, 0);
    r.clear(); // never show the previous scene in the new place
    top.container.appendChild(r.domElement);
    this.ro?.observe(top.container);
    this.resize();
    top.opts.onActive?.(true);
    this.kick();
  }

  /** start drawing again, if it stood still */
  private kick() {
    if (this.raf || !this.current) return;
    clearTimeout(this.nap);
    this.nap = 0;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  private resize() {
    const h = this.current;
    if (!h || !this.renderer) return;
    const rect = h.container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const hh = Math.max(1, Math.round(rect.height));
    h.size = { w, h: hh };
    h.dirty = true;
    this.kick();
    const pr = Math.min(window.devicePixelRatio || 1, h.opts.maxPixelRatio ?? 2);
    this.renderer.setPixelRatio(Math.max(Math.min(pr, 1), pr * power.scale * (h.opts.heavy ? this.lean : 1)));
    this.renderer.setSize(w, hh, false);
    const cam = h.opts.camera as THREE.PerspectiveCamera | THREE.OrthographicCamera;
    if ((cam as THREE.PerspectiveCamera).isPerspectiveCamera) {
      (cam as THREE.PerspectiveCamera).aspect = w / hh;
      cam.updateProjectionMatrix();
    }
    h.opts.resize?.(w, hh);
  }

  /**
   * Phones that cannot keep up get a slightly softer picture instead of a
   * stuttering one, then a picture without extras, and in the end a steady 30
   * a second. If drawing fewer dots does not help, the sharp picture comes
   * back; and when the phone itself allows no more than 30 (battery saver),
   * nothing is taken away at all. core/power.ts remembers the outcome.
   */
  private adapt(ms: number) {
    if (this.locked) return;
    if (this.settle > 0) {
      this.settle--;
      return;
    }
    this.sum += Math.min(ms, 100);
    if (ms > SLOW_MS) this.late++;
    if (++this.count < WINDOW) return;
    // a single hiccup (something being loaded) says nothing about the phone: most pictures must be late
    const avg = this.late > WINDOW / 2 ? this.sum / this.count : Math.min(SLOW_MS, this.sum / this.count);
    this.count = this.sum = this.late = 0;
    if (this.current?.opts.aside && avg > SLOW_MS) {
      this.halved = true;
      return;
    }
    if (this.current?.opts.heavy) {
      // only this show gets softer; the games keep the sharpness they can handle
      const t = this.trial;
      this.trial = null;
      if (t && avg > t.avg * 0.9) {
        this.lean = t.scale;
        this.leanDone = true;
        this.resize();
      } else if (avg > SLOW_MS && !this.leanDone && this.renderer!.getPixelRatio() > 1) {
        this.trial = { scale: this.lean, avg };
        this.lean *= 0.8;
        this.settle = 8;
        this.resize();
      }
      return;
    }
    if (this.trial) {
      if (avg > this.trial.avg * 0.9) {
        power.set({ scale: this.trial.scale });
        this.sharp = true;
        // exactly thirty, whatever is drawn: that is the phone's own choice
        if (Math.abs(avg - 1000 / 30) < 1.2 && Math.abs(this.trial.avg - avg) < 1.2) this.locked = true;
        this.resize();
      }
      this.trial = null;
    } else if (avg > SLOW_MS) {
      if (!this.sharp && power.scale > 0.5 && this.renderer!.getPixelRatio() > 1) {
        this.trial = { scale: power.scale, avg };
        power.set({ scale: power.scale * 0.8 });
        this.settle = 8;
        this.resize();
      } else if (!power.eco) {
        power.set({ eco: true });
        this.settle = 30;
      } else if (avg > 24) {
        power.set({ half: true });
        this.locked = true;
      }
    }
  }

  private loop = (now: number) => {
    const h = this.current;
    if (h && !h.dirty && (h.paused || calm() === 2)) {
      // (after a long silence only a touch brings it back, see kick)
      this.raf = 0;
      if (calm() < 2) this.nap = window.setTimeout(() => this.kick(), 120);
      return;
    }
    this.raf = requestAnimationFrame(this.loop);
    if (!h || !this.renderer || document.hidden || !h.ready) {
      this.last = now;
      return;
    }
    const half = this.halved || power.half || ((power.eco || !!h.opts.aside) && !!h.opts.calm);
    // nobody touches anything: that saves half of the battery, and the eye hardly sees it
    const idle = !h.opts.heavy && quiet() > (h.opts.calm ? 2500 : 6000);
    const speed = calm() ? 20 : half || idle ? 30 : 60;
    if (speed === 60 && this.speed < 60) {
      this.settle = Math.max(this.settle, 8);
      this.count = this.sum = this.late = 0;
    }
    this.speed = speed;
    if (!this.pace.due(now, speed)) return;
    // a frame's timestamp may lie before the moment the loop was started, so never go back in time
    // (a heavy show keeps up with real time down to ten pictures a second)
    const dt = Math.max(0, Math.min(h.opts.heavy ? 0.1 : speed < 30 ? 0.07 : 0.05, (now - this.last) / 1000));
    if (speed === 60) this.adapt(now - this.last);
    this.last = now;
    if (dt > 0) this.fps = this.fps * 0.95 + (1 / dt) * 0.05;
    this.elapsed += dt;
    const every = Math.max(h.opts.shadowEvery ?? 1, speed < 60 && !h.opts.heavy ? 2 : 1);
    this.renderer.shadowMap.autoUpdate = every <= 1;
    if (every > 1) this.renderer.shadowMap.needsUpdate = h.dirty || this.frame++ % every === 0;
    h.dirty = false;
    h.opts.update?.(dt, this.elapsed);
    if (h.opts.clearColor !== undefined && h.opts.clearColor !== null) this.renderer.setClearColor(h.opts.clearColor, 1);
    else this.renderer.setClearColor(0x000000, 0);
    this.renderer.render(h.opts.scene, h.opts.camera);
    if (h.opts.afterRender) {
      const r = this.renderer;
      r.autoClear = false;
      h.opts.afterRender(r, h.size.w, h.size.h);
      r.autoClear = true;
      r.setScissorTest(false);
      r.setViewport(0, 0, h.size.w, h.size.h);
    }
  };

  /** Convert a client point to normalised device coords for the active stage. */
  ndc(h: StageHandle, clientX: number, clientY: number, out = new THREE.Vector2()) {
    const rect = h.container.getBoundingClientRect();
    out.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    return out;
  }
}

export const stage = new StageRenderer();

/* ------------------------------------------------------------------ */
/* Snapshot renderer                                                    */
/* ------------------------------------------------------------------ */

let snapRenderer: THREE.WebGLRenderer | null = null;

export function snapshot(scene: THREE.Scene, camera: THREE.Camera, w: number, h: number, type: 'image/png' | 'image/webp' = 'image/png'): string {
  if (!snapRenderer) {
    snapRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    snapRenderer.outputColorSpace = THREE.SRGBColorSpace;
    snapRenderer.toneMapping = THREE.NeutralToneMapping;
    snapRenderer.toneMappingExposure = 1.05;
    snapRenderer.shadowMap.enabled = true;
    snapRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    snapRenderer.setClearColor(0x000000, 0);
    snapRenderer.debug.checkShaderErrors = import.meta.env.DEV;
  }
  snapRenderer.setPixelRatio(1);
  snapRenderer.setSize(w, h, false);
  applyEnv(snapRenderer, scene as THREE.Scene);
  if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
    (camera as THREE.PerspectiveCamera).aspect = w / h;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  }
  snapRenderer.render(scene, camera);
  return snapRenderer.domElement.toDataURL(type, 0.92);
}

/** Standard dreamy lighting rig (hemisphere + warm key with soft shadows + cool fill). */
/** size of the shadow picture: on a phone the finest one is far more than anyone can see */
export const shadowMapSize = (wide = 2048) => (power.eco ? 768 : Math.min(window.innerWidth, window.innerHeight) < 600 ? wide / 2 : wide);

export function dreamyLights(opts: { shadow?: boolean; shadowSize?: number; keyIntensity?: number; area?: number } = {}) {
  const g = new THREE.Group();
  g.name = 'lights';
  const hemi = new THREE.HemisphereLight('#fff1fb', '#b59ad8', 1.35);
  g.add(hemi);
  const key = new THREE.DirectionalLight('#fff0dc', opts.keyIntensity ?? 2.1);
  key.position.set(4, 9, 6);
  if (opts.shadow !== false) {
    key.castShadow = true;
    const s = opts.shadowSize ?? 1024;
    key.shadow.mapSize.set(s, s);
    const a = opts.area ?? 6;
    const cam = key.shadow.camera as THREE.OrthographicCamera;
    cam.left = -a;
    cam.right = a;
    cam.top = a;
    cam.bottom = -a;
    cam.near = 0.5;
    cam.far = 40;
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
  }
  g.add(key);
  g.add(key.target);
  const fill = new THREE.DirectionalLight('#c9b8ff', 0.7);
  fill.position.set(-6, 4, 3);
  g.add(fill);
  const rim = new THREE.DirectionalLight('#ffd0e6', 0.9);
  rim.position.set(-2, 5, -7);
  g.add(rim);
  return { group: g, key, hemi, fill, rim };
}
