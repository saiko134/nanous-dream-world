/**
 * Item library + factory. Each kind/colour combination is modelled once and
 * cloned for every placement (geometry and materials are shared).
 */
import * as THREE from 'three';
import { ModelBuilder } from '../../../three/builder';
import type { ItemDef, PostCtx } from '../itemTypes';
import { FURNITURE } from './furniture';
import { DECOR } from './decor';
import { SMALL } from './small';
import { THINGS } from './things';
import { FLOOR_EXTRAS, RUG_EXTRAS, WALL_DECOR } from './extras';

export const ITEMS: Record<string, ItemDef> = { ...FURNITURE, ...DECOR, ...SMALL, ...THINGS, ...WALL_DECOR, ...FLOOR_EXTRAS, ...RUG_EXTRAS };

export function itemDef(kind: string): ItemDef {
  const d = ITEMS[kind];
  if (!d) throw new Error(`Unknown item kind "${kind}"`);
  return d;
}

/** Resolve a colour variant (index into the palette, or an explicit hex). */
export function variantColors(kind: string, v?: number | string): { c: string; a: string; index: number } {
  const d = itemDef(kind);
  const pal = d.colors && d.colors.length ? d.colors : ['#ffffff'];
  if (typeof v === 'string') return { c: v, a: pal[1] ?? pal[0], index: -1 };
  const i = Math.max(0, Math.min(pal.length - 1, v ?? 0));
  return { c: pal[i], a: pal[(i + 1) % pal.length], index: i };
}

export function itemKey(kind: string, v?: number | string) {
  return `${kind}|${variantColors(kind, v).c}`;
}

/**
 * Builds and caches item prototypes. Each game / thumbnail job owns a
 * factory and disposes it when done, so caches never share GPU buffers
 * across screens that live at the same time.
 */
export class ItemFactory {
  private protos = new Map<string, THREE.Group>();
  constructor(public ctx: PostCtx) {}

  /** The one model that every copy of this item shares. Returns true when it had to be made. */
  prepare(kind: string, v: number | string | undefined): boolean {
    const { c, a } = variantColors(kind, v);
    const key = `${kind}|${c}`;
    if (this.protos.has(key)) return false;
    const d = itemDef(kind);
    const b = new ModelBuilder();
    d.build(b, c, a);
    const proto = b.build(kind);
    d.post?.(proto, { ...this.ctx, color: c });
    proto.userData.kind = kind;
    this.protos.set(key, proto);
    return true;
  }

  /** A fresh instance of an item model (origin bottom-centre, facing +Z). */
  make(kind: string, v: number | string | undefined): THREE.Group {
    this.prepare(kind, v);
    const g = this.protos.get(itemKey(kind, v))!.clone(true);
    // tagged / special meshes get their own material so they can animate independently
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.userData.tag || m.name === 'art')) {
        m.material = (m.material as THREE.Material).clone();
      }
    });
    g.userData.kind = kind;
    return g;
  }

  dispose() {
    for (const p of this.protos.values())
      p.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        if (m.userData.tag || m.name === 'art') (m.material as THREE.Material).dispose();
      });
    this.protos.clear();
  }
}
