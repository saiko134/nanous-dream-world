/**
 * <CatStage> — a live 3D view of the cat in one of the environments.
 * Uses the shared stage renderer; when another stage is in front it shows
 * a still captured from its last frame so transitions never look empty.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import * as THREE from 'three';
import { Cat, type CatAction, type CatLook, type CatPose } from './CatRig';
import { lookKey } from './portraits';
import { buildEnvironment, type EnvKind } from '../scenes/environments';
import { stage, dreamyLights, type StageHandle } from '../three/stage';
import { useEnv } from '../three/env';
import { disposeObject } from '../three/builder';
import { haptic } from '../core/feedback';

/** Softens the bottom edge inside the 3D picture; a CSS mask over a live canvas is far more expensive. */
function bottomFade(px: number) {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uH: { value: 1 } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform float uH; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, clamp(gl_FragCoord.y / uH, 0.0, 1.0)); }',
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.SrcAlphaFactor,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  scene.add(quad);
  const cam = new THREE.Camera();
  return {
    draw(r: THREE.WebGLRenderer) {
      mat.uniforms.uH.value = px * r.getPixelRatio();
      r.render(scene, cam);
    },
    dispose() {
      quad.geometry.dispose();
      mat.dispose();
    },
  };
}

export interface CatStageApi {
  cat: Cat;
  play(a: CatAction): void;
  equipBurst(): void;
  /** lightning on the doom stage */
  strike(): void;
}

interface Props {
  env: EnvKind;
  look: CatLook;
  pose?: CatPose;
  /** bring this stage to the front (e.g. its tab is visible) */
  active?: boolean;
  /** drag to spin the cat on its pedestal */
  turntable?: boolean;
  className?: string;
  style?: CSSProperties;
  onReady?: (api: CatStageApi) => void;
  /** the first picture of the cat is on the screen */
  onShown?: () => void;
  onTapObject?: (name: string) => void;
  /** react to taps with a random cat reaction */
  tapToReact?: boolean;
  zoom?: number;
  /** let the lowest n pixels melt into the page */
  fade?: number;
  /** the cat only keeps a game company */
  aside?: boolean;
  /** the colour everything glows in (doom stage), or the two colours of the room (closet) */
  tint?: string;
  /** something extra to put on him, once */
  dress?: (cat: Cat) => void;
}

/** how far his ears, or the hat on top of them, reach above his feet (before he is scaled) */
function heightOf(cat: Cat): number {
  cat.root.updateWorldMatrix(true, true);
  const back = cat.root.matrixWorld.clone().invert();
  const box = new THREE.Box3();
  let top = 0;
  cat.root.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m === cat.hitbox) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    top = Math.max(top, box.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld).applyMatrix4(back).max.y);
  });
  return top;
}

export function CatStage({ env, look, pose = 'sit', active = true, turntable, className, style, onReady, onShown, onTapObject, tapToReact = true, zoom = 1, fade = 0, aside, tint, dress }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const catRef = useRef<Cat | null>(null);
  const handleRef = useRef<StageHandle | null>(null);
  const stillRef = useRef<HTMLCanvasElement>(null);
  const [isLive, setLive] = useState(true);
  const spin = useRef({ angle: 0, vel: 0, dragging: false, lastX: 0, base: 0 });
  const burst = useRef(0);
  const paint = useRef<((c: string) => void) | undefined>(undefined);
  const refit = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    const container = ref.current!;
    const scene = new THREE.Scene();
    useEnv(scene, 0.5);
    const lights = dreamyLights({ area: env === 'island' ? 5 : env === 'garden' ? 4.4 : env === 'shore' ? 3.6 : 3, shadowSize: env === 'island' ? 1024 : 1024 });
    scene.add(lights.group);
    const e = buildEnvironment(env);
    scene.add(e.group);
    e.light?.(lights);
    paint.current = e.tint;
    if (tint) e.tint?.(tint);
    // on the island it is only a few centimetres tall
    const cat = new Cat(look, { lod: env === 'island' ? 'low' : 'high' });
    cat.root.position.copy(e.catPos);
    cat.root.scale.setScalar(e.catScale);
    cat.root.rotation.y = e.catRotY;
    spin.current.base = e.catRotY;
    if (dress) {
      dress(cat);
      spin.current.base = cat.root.rotation.y;
    }
    cat.setPose(pose, 0);
    if (e.frame) cat.update(0.02);
    (env === 'island' ? e.group : scene).add(cat.root);
    catRef.current = cat;
    const baseFov = e.camera.fov / zoom;
    e.camera.fov = baseFov;
    e.camera.updateProjectionMatrix();
    // keep the important part of the scene inside narrow (portrait) views
    const fitHalf = env === 'island' ? 4.3 : env === 'pedestal' || env === 'podium' ? 1.7 : env === 'doom' ? 1.95 : 0;
    const camDist = e.camera.position.length();
    let size: [number, number] = [0, 0];
    const fitView = (w: number, h: number) => {
      size = [w, h];
      if (e.frame) return w && h ? e.frame(w, h, heightOf(cat)) : undefined;
      const aspect = w / Math.max(1, h);
      let fov = baseFov;
      if (fitHalf > 0) {
        const needH = Math.atan(fitHalf / camDist);
        const v = 2 * Math.atan(Math.tan(needH) / aspect) * (180 / Math.PI);
        fov = Math.min(62, Math.max(baseFov, v));
      }
      // the dressing room on a low phone: a step back, so all of him fits between the buttons and the name plate
      if (env === 'closet') fov = baseFov * Math.min(1.24, Math.max(1, 335 / h));
      e.camera.fov = fov;
      e.camera.updateProjectionMatrix();
    };

    refit.current = () => e.frame && fitView(...size);

    const ring = e.group.getObjectByName('equipRing') as THREE.Mesh | undefined;
    const melt = fade ? bottomFade(fade) : null;

    let shown = false;
    let near = false;
    const handle = stage.attach(container, {
      scene,
      camera: e.camera,
      maxPixelRatio: 2,
      shadowEvery: 3,
      calm: true,
      aside,
      warmUp: true,
      afterRender: melt ? (r) => melt.draw(r) : undefined,
      resize: fitView,
      update: (dt, t) => {
        if (!shown) {
          shown = true;
          onShown?.();
        }
        e.update(dt, t);
        const s = spin.current;
        if (turntable) {
          if (!s.dragging) {
            s.vel *= Math.exp(-3 * dt);
            s.angle += s.vel * dt;
            // ease back towards the front
            if (Math.abs(s.vel) < 0.3) s.angle += (Math.round(s.angle / (Math.PI * 2)) * Math.PI * 2 - s.angle) * Math.min(1, dt * 1.5);
          }
          cat.root.rotation.y = s.base + s.angle;
        }
        if (burst.current > 0) {
          burst.current = Math.max(0, burst.current - dt);
          const u = 1 - burst.current / 1.1;
          cat.root.scale.setScalar(e.catScale * (u < 0.35 ? 1 - Math.sin((u / 0.35) * Math.PI) * 0.25 : 1 + Math.sin(((u - 0.35) / 0.65) * Math.PI) * 0.08));
          cat.root.rotation.y = s.base + s.angle + (u < 0.5 ? Math.sin(u * Math.PI * 2) * Math.PI * 2 * 0.5 : 0);
          if (ring) {
            (ring.material as THREE.MeshBasicMaterial).opacity = Math.sin(u * Math.PI) * 0.9;
            ring.scale.setScalar(0.6 + u * 0.7);
          }
        }
        // nobody touches him: then there is a butterfly to look at
        if (e.interest && !near) cat.lookAt(e.interest());
        cat.update(dt);
      },
      onActive: (on) => {
        setLive(on);
        const copy = stillRef.current;
        if (!on && copy && handle?.ready) {
          // keep the last picture: copied on the graphics chip, no slow image encoding
          const r = stage.renderer!;
          r.render(scene, e.camera);
          if (melt) {
            r.autoClear = false;
            melt.draw(r);
            r.autoClear = true;
          }
          const k = Math.min(1, 1.5 / r.getPixelRatio());
          copy.width = Math.max(1, Math.round(r.domElement.width * k));
          copy.height = Math.max(1, Math.round(r.domElement.height * k));
          copy.getContext('2d')?.drawImage(r.domElement, 0, 0, copy.width, copy.height);
        }
      },
    }, !active);
    handleRef.current = handle;

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const lookPoint = new THREE.Vector3();
    let downX = 0;
    let downY = 0;
    let downT = 0;

    const onMove = (ev: PointerEvent) => {
      if (!stage.isActive(handle)) return;
      near = true;
      stage.ndc(handle, ev.clientX, ev.clientY, ndc);
      ray.setFromCamera(ndc, e.camera);
      // look at a point on a plane in front of the cat
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(e.catPos.z + 2.5));
      if (ray.ray.intersectPlane(plane, lookPoint)) cat.lookAt(lookPoint);
      const s = spin.current;
      if (s.dragging && turntable) {
        const dx = ev.clientX - s.lastX;
        s.lastX = ev.clientX;
        s.angle += dx * 0.012;
        s.vel = dx * 0.7;
      }
    };
    const onDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
      downT = performance.now();
      if (turntable) {
        spin.current.dragging = true;
        spin.current.lastX = ev.clientX;
        spin.current.vel = 0;
      }
    };
    const onUp = (ev: PointerEvent) => {
      spin.current.dragging = false;
      const moved = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (moved > 10 || performance.now() - downT > 600) return;
      if (!stage.isActive(handle)) return;
      stage.ndc(handle, ev.clientX, ev.clientY, ndc);
      ray.setFromCamera(ndc, e.camera);
      const hits = ray.intersectObjects([cat.hitbox, ...e.tappables], false);
      if (!hits.length) return;
      const name = hits[0].object.name;
      if (name === 'catHitbox') {
        if (tapToReact) {
          cat.play('tap');
          haptic('light');
        }
        onTapObject?.('cat');
      } else if (e.poke?.(name)) {
        haptic('light');
        // he looks at what you did, and likes it
        const at = hits[0].point;
        near = true;
        cat.lookAt(at);
        if (name === 'cushion' || name === 'castle') cat.play(name === 'castle' ? 'happy' : 'surprised');
        clearTimeout(rest);
        rest = setTimeout(() => (near = false), 1600);
      } else onTapObject?.(name);
    };
    let rest: ReturnType<typeof setTimeout> | undefined;
    const onLeave = () => {
      near = false;
      cat.lookAt(null);
      spin.current.dragging = false;
    };
    container.addEventListener('pointermove', onMove);
    container.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    container.addEventListener('pointerleave', onLeave);

    onReady?.({
      cat,
      play: (a) => cat.play(a),
      equipBurst: () => {
        burst.current = 1.1;
        cat.fx.burst('sparkle', 18);
        e.cheer?.();
        setTimeout(() => cat.play('happy'), 500);
      },
      strike: () => e.strike?.(),
    });

    return () => {
      clearTimeout(rest);
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      container.removeEventListener('pointerleave', onLeave);
      stage.detach(handle);
      cat.dispose();
      disposeObject(e.group);
      melt?.dispose();
      catRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [env]);

  const key = lookKey(look);
  useEffect(() => {
    catRef.current?.setLook(look);
    refit.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (tint) paint.current?.(tint);
  }, [tint]);

  useEffect(() => {
    catRef.current?.setPose(pose);
  }, [pose]);

  useEffect(() => {
    const h = handleRef.current;
    if (!h) return;
    if (active) stage.activate(h);
    stage.setPaused(h, !active);
  }, [active, env]);

  return (
    <div ref={ref} className={`cat-stage ${className ?? ''}`} style={{ position: 'relative', touchAction: turntable ? 'none' : 'pan-y', ...style }} data-noswipe={turntable ? '' : undefined}>
      <canvas ref={stillRef} className="cat-still" width={1} height={1} aria-hidden style={{ display: isLive ? 'none' : 'block' }} />
    </div>
  );
}
