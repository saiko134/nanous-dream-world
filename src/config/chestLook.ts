/** The colours of the chests: the 3D model, its light and the sky behind it use the same ones. */
import type { ChestKind } from './road';

export interface ChestLook {
  wood: [string, string];
  trim: string;
  dark: string;
  velvet: string;
  gem: string;
  glow: string;
  /** the rays in the sky while it opens */
  sky: string;
  /** more of everything */
  rich: boolean;
}
export const CHEST_LOOK: Record<ChestKind, ChestLook> = {
  small: { wood: ['#a77bea', '#9468dc'], trim: '#f4c04a', dark: '#5a3a9c', velvet: '#ff86b6', gem: '#ff5f9e', glow: '#ffd98a', sky: '#b45cff', rich: false },
  big: { wood: ['#4a35a8', '#3d2a94'], trim: '#ffc93c', dark: '#241668', velvet: '#c83a86', gem: '#ff3f78', glow: '#ffcf5e', sky: '#6f63ff', rich: true },
  week1: { wood: ['#5cc9b0', '#49b69e'], trim: '#eea764', dark: '#1f6f62', velvet: '#ffe3b8', gem: '#ff9a4a', glow: '#b8ffe6', sky: '#25dba6', rich: false },
  week2: { wood: ['#5aa8ee', '#4797e2'], trim: '#dfe8f6', dark: '#235a9c', velvet: '#ffd3e6', gem: '#4ad6ff', glow: '#bfe6ff', sky: '#3aa6ff', rich: false },
  week3: { wood: ['#f0588f', '#de467f'], trim: '#ffd047', dark: '#8f1c4e', velvet: '#fff0d8', gem: '#8a5bff', glow: '#ffc2dc', sky: '#ff4f9e', rich: true },
};
