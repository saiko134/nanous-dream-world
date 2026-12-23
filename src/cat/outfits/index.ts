/** The outfits of the album: one for every kind of full set (src/config/album.ts). */
import type { SkinId } from '../../config/cosmetics';
import type { SkinBuilder } from '../dress';
import { captainCosmo } from './cosmo';
import { frostPrince } from './frost';
import { sunPharaoh } from './pharaoh';
import { sakuraShogun } from './sakura';
import { sundaeBest } from './sundae';
import { tidalKing } from './tidal';

export const ALBUM_SKINS: Partial<Record<SkinId, SkinBuilder>> = { captainCosmo, frostPrince, sakuraShogun, sundaeBest, sunPharaoh, tidalKing };
