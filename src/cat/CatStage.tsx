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

export interface CatStageApi {
  cat: Cat;
  play(a: CatAction): void;
  equipBurst(): void;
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
  onTapObject?: (name: string) => void;
  /** react to taps with a random cat reaction */
  tapToReact?: boolean;
  zoom?: number;
}

export function CatStage({ env, look, pose = 'sit', active = true, turntable, className, style, onReady, onTapObject, tapToReact = true, zoom = 1 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const catRef = useRef<Cat | null>(null);
  const handleRef = useRef<StageHandle | null>(null);
  const [still, setStill] = useState<string | null>(null);
  const [isLive, setLive] = useState(false);
  const spin = useRef({ angle: 0, vel: 0, dragging: false, lastX: 0, base: 0 });
  const burst = useRef(0);

  useEffect(() => {
    const container = ref.current!;
    const scene = new THREE.Scene();
    useEnv(scene, 0.5);
    const lights = dreamyLights({ area: env === 'island' ? 5 : 3, shadowSize: env === 'island' ? 1024 : 1024 });
    scene.add(lights.group);
    const e = buildEnvironment(env);
    scene.add(e.group);
    const cat = new Cat(look);
    cat.root.position.copy(e.catPos);
    cat.root.scale.setScalar(e.catScale);
    cat.root.rotation.y = e.catRotY;
    spin.current.base = e.catRotY;
    cat.setPose(pose, 0);
    (env === 'island' ? e.group : scene).add(cat.root);
    catRef.current = cat;
    const baseFov = e.camera.fov / zoom;
    e.camera.fov = baseFov;
    e.camera.updateProjectionMatrix();
    // keep the important part of the scene inside narrow (portrait) views
    const fitHalf = env === 'island' ? 4.3 : env === 'pedestal' || env === 'podium' ? 1.7 : 0;
    const camDist = e.camera.position.length();
    const fitView = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      let fov = baseFov;
      if (fitHalf > 0) {
        const needH = Math.atan(fitHalf / camDist);
        const v = 2 * Math.atan(Math.tan(needH) / aspect) * (180 / Math.PI);
        fov = Math.min(62, Math.max(baseFov, v));
      }
      e.camera.fov = fov;
      e.camera.updateProjectionMatrix();
    };

    const ring = e.group.getObjectByName('equipRing') as THREE.Mesh | undefined;

    const handle = stage.attach(container, {
      scene,
      camera: e.camera,
      maxPixelRatio: 2,
      resize: fitView,
      update: (dt, t) => {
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
        cat.update(dt);
      },
      onActive: (on) => {
        setLive(on);
        if (!on) {
          try {
            const r = stage.renderer!;
            r.render(scene, e.camera);
            setStill(r.domElement.toDataURL('image/png'));
          } catch {
            /* ignore */
          }
        }
      },
    });
    handleRef.current = handle;

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const lookPoint = new THREE.Vector3();
    let downX = 0;
    let downY = 0;
    let downT = 0;

    const onMove = (ev: PointerEvent) => {
      if (!stage.isActive(handle)) return;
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
      } else onTapObject?.(name);
    };
    const onLeave = () => {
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
        setTimeout(() => cat.play('happy'), 500);
      },
    });

    return () => {
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      container.removeEventListener('pointerleave', onLeave);
      stage.detach(handle);
      cat.dispose();
      disposeObject(e.group);
      catRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [env]);

  const key = lookKey(look);
  useEffect(() => {
    catRef.current?.setLook(look);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    catRef.current?.setPose(pose);
  }, [pose]);

  useEffect(() => {
    if (active && handleRef.current) stage.activate(handleRef.current);
  }, [active]);

  return (
    <div ref={ref} className={`cat-stage ${className ?? ''}`} style={{ position: 'relative', touchAction: turntable ? 'none' : 'pan-y', ...style }} data-noswipe={turntable ? '' : undefined}>
      {!isLive && still && <img src={still} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />}
    </div>
  );
}
