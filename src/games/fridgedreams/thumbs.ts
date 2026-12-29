/** Pictures of finished fridges for the map, the gallery and the hub card. */
import * as THREE from 'three';
import { snapshot } from '../../three/stage';
import { useEnv } from '../../three/env';
import { FridgeScene, FridgeView, WALL, makeThing, spotCenter } from './fridgeScene';
import { GoodsFactory } from './models';
import { fridgeLevel } from './levels';
import { GOOD_IDS, GOODS, type GoodId } from './goods';
import { CUSHION } from './notes';
import { cushionModel, goldenShelf } from './noteModels';

let factory: GoodsFactory | null = null;
const goods = () => (factory ??= new GoodsFactory());

export function fridgeThumb(index: number, w = 360, h = 300): string {
  const level = fridgeLevel(index);
  const f = new FridgeScene(level, { shadowSize: 512 });
  f.setDoors(1);
  level.things.forEach((t, i) => {
    const s = level.solution[i];
    const m = makeThing(goods(), t.good, t.v, s.turned);
    spotCenter(level, i, s, m.group.position);
    f.things.add(m.group);
  });
  level.bays.forEach((b) => {
    for (const [x, y] of b.tins) {
      const g = goods().tin();
      g.position.set(b.x + x + 0.5, b.y + y, -0.5);
      f.things.add(g);
    }
  });
  // what his note was about stays to be seen
  const { note } = level;
  if (note?.kind === 'shelf') f.root.add(goldenShelf(level.bays[note.bay]));
  if (note?.kind === 'nap') {
    const c = cushionModel();
    c.position.set(level.bays[note.bay].x + note.x + CUSHION / 2, level.bays[note.bay].y, 0);
    f.root.add(c);
  }
  const view = new FridgeView(0.15);
  view.fit(w, h, { x0: -WALL, x1: level.W + WALL, y0: -WALL, y1: f.top }, { x: 14, y: 10, w: w - 28, h: h - 20 });
  const url = snapshot(f.scene, view.camera, w, h, 'image/webp');
  f.dispose();
  return url;
}

/** one kind of grocery on its own (dev sheet, the ready-made pictures for the card) */
let studio: { scene: THREE.Scene; view: FridgeView } | null = null;
const goodCache = new Map<string, string>();
export function goodThumb(id: GoodId, v = 0, size = 120): string {
  const key = `${id}:${v}:${size}`;
  const hit = goodCache.get(key);
  if (hit) return hit;
  if (!studio) {
    const scene = new THREE.Scene();
    useEnv(scene, 0.55);
    const l = new FridgeScene(fridgeLevel(0), { shadows: false }).lights;
    scene.add(l.group);
    studio = { scene, view: new FridgeView(0.2) };
  }
  const d = GOODS[id];
  const g = goods().one(id, v);
  g.rotation.y = -0.28;
  studio.scene.add(g);
  const m = Math.max(d.w, d.h);
  studio.view.fit(size, size, { x0: -m / 2, x1: m / 2, y0: d.h / 2 - m / 2, y1: d.h / 2 + m / 2 }, { x: size * 0.07, y: size * 0.07, w: size * 0.86, h: size * 0.86 });
  const url = snapshot(studio.scene, studio.view.camera, size, size, 'image/png');
  studio.scene.remove(g);
  goodCache.set(key, url);
  return url;
}
export const ALL_GOODS = GOOD_IDS;
