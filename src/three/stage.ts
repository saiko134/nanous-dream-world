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
}

export interface StageHandle {
  id: number;
  container: HTMLElement;
  opts: StageOptions;
  size: { w: number; h: number };
}

class StageRenderer {
  renderer: THREE.WebGLRenderer | null = null;
  private stack: StageHandle[] = [];
  private nextId = 1;
  private raf = 0;
  private last = 0;
  private elapsed = 0;
  private ro: ResizeObserver | null = null;
  private current: StageHandle | null = null;
  /** frames per second (smoothed) — handy for the dev overlay */
  fps = 60;

  private ensure() {
    if (this.renderer) return this.renderer;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.setClearColor(0x000000, 0);
    r.domElement.style.width = '100%';
    r.domElement.style.height = '100%';
    r.domElement.style.display = 'block';
    r.domElement.style.touchAction = 'none';
    r.domElement.className = 'stage-canvas';
    this.renderer = r;
    this.ro = new ResizeObserver(() => this.resize());
    return r;
  }

  attach(container: HTMLElement, opts: StageOptions): StageHandle {
    this.ensure();
    const h: StageHandle = { id: this.nextId++, container, opts, size: { w: 1, h: 1 } };
    this.stack.push(h);
    this.activateTop();
    return h;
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
      this.raf = 0;
      return;
    }
    applyEnv(r, top.opts.scene);
    top.container.appendChild(r.domElement);
    this.ro?.observe(top.container);
    this.resize();
    top.opts.onActive?.(true);
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    }
  }

  private resize() {
    const h = this.current;
    if (!h || !this.renderer) return;
    const rect = h.container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const hh = Math.max(1, Math.round(rect.height));
    h.size = { w, h: hh };
    const pr = Math.min(window.devicePixelRatio || 1, h.opts.maxPixelRatio ?? 2);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, hh, false);
    const cam = h.opts.camera as THREE.PerspectiveCamera | THREE.OrthographicCamera;
    if ((cam as THREE.PerspectiveCamera).isPerspectiveCamera) {
      (cam as THREE.PerspectiveCamera).aspect = w / hh;
      cam.updateProjectionMatrix();
    }
    h.opts.resize?.(w, hh);
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    // a frame's timestamp may lie before the moment the loop was started, so never go back in time
    const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
    this.last = now;
    if (dt > 0) this.fps = this.fps * 0.95 + (1 / dt) * 0.05;
    this.elapsed += dt;
    const h = this.current;
    if (!h || !this.renderer) return;
    if (document.hidden) return;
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
