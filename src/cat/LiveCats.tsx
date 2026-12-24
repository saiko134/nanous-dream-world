/**
 * <LiveCats> — real cats where there used to be pictures: on the podium of the
 * leaderboard and on a profile. It lies behind everything in its (positioned)
 * parent and puts a cat exactly where every still with `data-cat` stands. Until
 * the first real picture is there, or when this phone cannot draw it, the
 * stills are simply shown.
 */
import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { Cat, type CatAction, type CatLook } from './CatRig';
import { TALL, lookKey } from './portraits';
import { dreamyLights, stage, type StageHandle } from '../three/stage';
import { useEnv } from '../three/env';
import { power } from '../core/power';
import { haptic, sfx } from '../core/feedback';

/** how a still of a whole cat is framed: so many units high, and his paws so far down */
const STILL_UNITS = 3.16;
const STILL_PAWS = 0.857;
const FOV = 16;
/** what they do when nobody touches them */
const MOODS: CatAction[] = ['happy', 'nod', 'stretch', 'yawn', 'meow', 'purr', 'pawReach', 'twitch', 'happy', 'nod'];

export interface LiveCatsApi {
  play(i: number, a: CatAction): void;
  /** a hop on the spot */
  hop(i: number): void;
}
interface Props {
  looks: CatLook[];
  /** order in which they jump in (the last one gets the applause) */
  order?: number[];
  /** taps on a cat (without it, taps go through to the page) */
  onTap?: (i: number) => void;
  /** room above the parent, for ears, crowns and jumps */
  above?: number;
  api?: RefObject<LiveCatsApi | null>;
  /** they jump in one after the other instead of just being there */
  entrance?: boolean;
}

interface Actor {
  cat: Cat;
  shadow: THREE.Mesh;
  x: number;
  y: number;
  k: number;
  /** seconds until he jumps in (below 0: he is on his way or there) */
  wait: number;
  air: number;
  v: number;
  squash: number;
  bounces: number;
  next: number;
  /** a turn around his own axis: 1 → 0 */
  spin: number;
}

export function LiveCats({ looks, order, onTap, above = 40, api, entrance = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLCanvasElement>(null);
  const actors = useRef<Actor[]>([]);
  const tap = useRef(onTap);
  tap.current = onTap;
  const enter = useRef<() => void>(() => {});
  const worn = useRef(looks);

  useEffect(() => {
    const box = ref.current!;
    const parent = box.parentElement!;
    // the stills wait a moment: when this works nobody needs to see them
    const giveUp = setTimeout(() => parent.classList.add('stills-on'), 2600);
    let handle: StageHandle;
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
    const list: Actor[] = [];
    const lights = dreamyLights({ area: 5, shadowSize: 1024 });
    const shade = new THREE.ShadowMaterial({ opacity: 0.26 });
    const disc = new THREE.CircleGeometry(1.5, 32).rotateX(-Math.PI / 2);
    let shown = false;
    let clock = 0;
    let size = { w: 1, h: 1 };

    /** every cat on the spot of his still */
    const place = () => {
      const all = [...parent.querySelectorAll<HTMLElement>('[data-cat]')];
      const b = box.getBoundingClientRect();
      if (!all.length || b.width < 2) return;
      // one unit is what it is in the biggest still
      const big = Math.max(...all.map((e) => e.offsetWidth));
      const unit = big / STILL_UNITS;
      const tall = size.h / unit;
      const far = tall / 2 / Math.tan(((FOV / 2) * Math.PI) / 180);
      cam.position.set(0, tall / 2 + far * 0.09, far);
      cam.lookAt(0, tall / 2, 0);
      cam.updateMatrixWorld();
      for (const e of all) {
        const a = list[Number(e.dataset.cat)];
        if (!a) continue;
        // (where it lies in the page, not where an animation has it right now)
        let x = e.offsetWidth / 2;
        let y = e.offsetHeight - e.offsetWidth * (1 - STILL_PAWS);
        for (let n: HTMLElement | null = e; n && n !== parent; n = n.offsetParent as HTMLElement | null) {
          x += n.offsetLeft;
          y += n.offsetTop;
        }
        // (a crown or a throne makes him a little smaller, as on his picture)
        a.k = e.offsetWidth / big / (1 + (TALL[worn.current[Number(e.dataset.cat)]?.skin] ?? 0) * 0.75);
        a.x = (x - box.offsetLeft - size.w / 2) / unit;
        a.y = (size.h - (y - box.offsetTop)) / unit;
        a.shadow.position.set(a.x, a.y, 0);
        a.shadow.scale.setScalar(a.k);
      }
      const t = lights.group.getObjectByProperty('castShadow', true) as THREE.DirectionalLight | undefined;
      if (t) {
        t.position.set(3, tall / 2 + 9, 5);
        t.target.position.set(0, tall / 2, 0);
      }
    };

    try {
      useEnv(scene, 0.5);
      scene.add(lights.group);
      looks.forEach((look, i) => {
        const cat = new Cat(look, { lod: power.eco ? 'low' : 'high' });
        cat.fx.voice = false;
        cat.setPose('sit', 0);
        const shadow = new THREE.Mesh(disc, shade);
        shadow.receiveShadow = true;
        scene.add(cat.root, shadow);
        list.push({ cat, shadow, x: 0, y: 0, k: 1, wait: 0, air: 0, v: 0, squash: 0, bounces: 0, next: 1.5 + i * 1.3, spin: 0 });
      });
      actors.current = list;
      enter.current = () => {
        place();
        list.forEach((a, i) => {
          const turn = order ? order.indexOf(i) : i;
          a.wait = entrance ? 0.12 + Math.max(0, turn) * 0.34 : 0;
          a.air = entrance ? 9 : 0;
          a.v = 0;
          a.bounces = 0;
        });
      };
      enter.current();
      handle = stage.attach(box, {
        scene,
        camera: cam,
        maxPixelRatio: 2,
        shadowEvery: 2,
        calm: true,
        warmUp: true,
        resize: (w, h) => {
          size = { w, h };
          cam.aspect = w / Math.max(1, h);
          cam.updateProjectionMatrix();
          place();
        },
        update: (dt) => {
          clock += dt;
          if (!shown) {
            shown = true;
            clearTimeout(giveUp);
            parent.classList.remove('stills-on');
            parent.classList.add('is-live');
            place();
          }
          list.forEach((a, i) => {
            if (a.wait > 0) a.wait -= dt;
            else if (a.air > 0 || a.v !== 0) {
              a.v -= 34 * dt;
              a.air += a.v * dt;
              if (a.air <= 0) {
                a.air = 0;
                const hard = Math.min(1, -a.v / 16);
                a.squash = Math.max(a.squash, 0.28 * hard);
                if (a.bounces === 0 && entrance) {
                  sfx('blockLand', { gain: 0.6 * hard, pitch: 0.85 + i * 0.15, minGap: 0.05 });
                  const last = !order || order.at(-1) === i;
                  a.cat.play(last ? 'victory' : 'happy');
                  a.cat.fx.burst('sparkle', last ? 16 : 7);
                }
                a.bounces++;
                a.v = -a.v > 7 ? -a.v * 0.28 : 0;
              }
            } else if ((a.next -= dt) <= 0) {
              // every now and then one of them has an idea of his own
              a.next = 3.2 + Math.random() * 4 + list.length * 0.8;
              const idea = Math.random();
              if (idea < 0.2) hop(i);
              else if (idea < 0.38 && list.length > 1) {
                // he looks at his neighbour
                const o = list[(i + 1) % list.length];
                a.cat.lookAt(new THREE.Vector3(o.x, o.y + 1.4 * o.k, 1.2));
                setTimeout(() => a.cat.lookAt(null), 1700);
              } else a.cat.play(MOODS[Math.floor(Math.random() * MOODS.length)]);
            }
            a.squash *= Math.exp(-dt * 9);
            a.spin = Math.max(0, a.spin - dt * 1.7);
            const wob = a.squash * Math.cos(clock * 34);
            const u = 1 - a.spin;
            const r = a.cat.root;
            r.visible = a.wait <= 0;
            a.shadow.visible = a.wait <= 0 && a.air < 1.5;
            r.position.set(a.x, a.y + a.air * a.k, 0);
            r.scale.set(a.k * (1 + wob * 0.6), a.k * (1 - wob), a.k * (1 + wob * 0.6));
            // turned to the middle a little, like people in a photo
            r.rotation.y = 0.076 - a.x * 0.05 + (a.spin > 0 ? (1 - (1 - u) ** 3) * Math.PI * 2 : 0);
            a.cat.update(dt);
          });
        },
        onActive: (on) => {
          const copy = still.current;
          if (!copy) return;
          copy.style.display = on ? 'none' : 'block';
          if (on || !shown || !stage.renderer) return;
          // somebody else needs the canvas: keep the last picture
          const r = stage.renderer;
          r.render(scene, cam);
          const k = Math.min(1, 1.5 / r.getPixelRatio());
          copy.width = Math.max(1, Math.round(r.domElement.width * k));
          copy.height = Math.max(1, Math.round(r.domElement.height * k));
          copy.getContext('2d')?.drawImage(r.domElement, 0, 0, copy.width, copy.height);
        },
      });
    } catch {
      // no 3D here: the pictures will do
      parent.classList.add('stills-on');
      return () => clearTimeout(giveUp);
    }

    const hop = (i: number) => {
      const a = list[i];
      if (!a || a.air > 0 || a.wait > 0) return;
      a.v = 7.5;
      a.air = 0.001;
      a.bounces = 1;
      if (Math.random() < 0.5) a.spin = 1;
    };
    if (api)
      api.current = {
        play: (i, what) => list[i]?.cat.play(what),
        hop,
      };

    const ro = new ResizeObserver(place);
    ro.observe(parent);

    // they follow the finger, wherever it is on the page
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const wall = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.6);
    const at = new THREE.Vector3();
    let calm: ReturnType<typeof setTimeout> | undefined;
    const point = (e: PointerEvent) => {
      if (!stage.isActive(handle)) return;
      stage.ndc(handle, e.clientX, e.clientY, ndc);
      ray.setFromCamera(ndc, cam);
      if (!ray.ray.intersectPlane(wall, at)) return;
      for (const a of list) a.cat.lookAt(at);
      clearTimeout(calm);
      calm = setTimeout(() => list.forEach((a) => a.cat.lookAt(null)), 1400);
    };
    let from: { x: number; y: number; t: number } | null = null;
    const down = (e: PointerEvent) => {
      from = { x: e.clientX, y: e.clientY, t: performance.now() };
      point(e);
    };
    const up = (e: PointerEvent) => {
      const s = from;
      from = null;
      if (!tap.current || !s || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10 || performance.now() - s.t > 600 || !stage.isActive(handle)) return;
      stage.ndc(handle, e.clientX, e.clientY, ndc);
      ray.setFromCamera(ndc, cam);
      const hit = ray.intersectObjects(
        list.map((a) => a.cat.hitbox),
        false,
      )[0];
      if (!hit) return;
      const i = list.findIndex((a) => a.cat.hitbox === hit.object);
      haptic('light');
      hop(i);
      list[i].cat.play('tap');
      list[i].cat.fx.burst('sparkle', 8);
      tap.current(i);
    };
    window.addEventListener('pointermove', point);
    window.addEventListener('pointerdown', point);
    if (onTap) {
      box.addEventListener('pointerdown', down);
      box.addEventListener('pointerup', up);
    }

    return () => {
      clearTimeout(giveUp);
      clearTimeout(calm);
      ro.disconnect();
      window.removeEventListener('pointermove', point);
      window.removeEventListener('pointerdown', point);
      box.removeEventListener('pointerdown', down);
      box.removeEventListener('pointerup', up);
      stage.detach(handle);
      parent.classList.remove('is-live', 'stills-on');
      for (const a of list) a.cat.dispose();
      disc.dispose();
      shade.dispose();
      actors.current = [];
      if (api) api.current = null;
    };
    // as many cats as there are places: other clothes are put on below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [looks.length]);

  const key = looks.map(lookKey).join('/');
  useEffect(() => {
    if (worn.current.map(lookKey).join('/') === key) return;
    worn.current = looks;
    // others on the podium: in with the new ones
    looks.forEach((l, i) => actors.current[i]?.cat.setLook(l));
    enter.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div ref={ref} className="live-cats" style={{ top: -above, pointerEvents: onTap ? 'auto' : 'none' }} aria-hidden>
      <canvas ref={still} className="cat-still" width={1} height={1} style={{ display: 'none' }} />
    </div>
  );
}
