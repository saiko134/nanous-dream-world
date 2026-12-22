/** The jewel artwork the player chose to hang in their rooms, as a texture. */
import * as THREE from 'three';

const cache = new Map<string, THREE.Texture>();

export async function featuredArtTexture(id: string | null): Promise<THREE.Texture | null> {
  if (!id || !id.startsWith('jd-')) return null;
  const hit = cache.get(id);
  if (hit) return hit;
  const index = parseInt(id.slice(3), 10) - 1;
  if (!(index >= 0)) return null;
  try {
    const { artThumb } = await import('../jeweldreams/thumbs');
    const url = artThumb(index, 320);
    if (!url) return null;
    const tex = await new THREE.TextureLoader().loadAsync(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    cache.set(id, tex);
    return tex;
  } catch {
    return null;
  }
}
