import type * as THREE from 'three';
import type { ModelBuilder } from '../../three/builder';
import type { Material } from '../../core/audio/sfx';

export type { Material };

/**
 * One kind of object that can be unpacked and placed.
 * Conventions: origin at the bottom centre, front faces +Z, size = [w(x), h(y), d(z)].
 */
export interface ItemDef {
  name: string;
  mat: Material;
  size: [number, number, number];
  /** floor (default), wall-mounted, small item that stands on furniture, or flat (rugs) */
  mount?: 'floor' | 'wall' | 'surface' | 'flat';
  /** local heights where other items can stand (shelves, table tops) */
  surfaces?: number[];
  /** colour variants; the first is the default */
  colors?: string[];
  /** has emissive parts that light up when the room is complete */
  glow?: boolean;
  /** warm point light added on completion (lamps) */
  light?: string;
  /** ambient animation after completion */
  anim?: 'sway' | 'flicker' | 'spin' | 'bob' | 'swing';
  build(b: ModelBuilder, c: string, a: string): void;
  /** extra meshes with UVs (pictures, windows) added after merging */
  post?(g: THREE.Group, ctx: PostCtx): void;
}

export interface PostCtx {
  color: string;
  /** texture for paintings (collected jewel art or a painted default) */
  art(seed: number): THREE.Texture;
}
