/** Each game's own colour in buttons, bars and little dots. */
import type { GameId } from '../config/games';
import type { BtnVariant } from './components';

export const GAME_LOOK: Record<GameId, { btn: BtnVariant; bar: string; dot: string }> = {
  dreamrooms: { btn: 'rose', bar: 'bar-rose', dot: '#f584ad' },
  jeweldreams: { btn: 'lav', bar: 'bar-lav', dot: '#a088ea' },
  dreamwars: { btn: 'plum', bar: 'bar-plum', dot: '#b858e8' },
  colorsort: { btn: 'coral', bar: 'bar-coral', dot: '#ff7d62' },
  dreamblocks: { btn: 'sky', bar: 'bar-sky', dot: '#4aa6f0' },
  fridgedreams: { btn: 'mint', bar: 'bar-mint', dot: '#3fb595' },
};
