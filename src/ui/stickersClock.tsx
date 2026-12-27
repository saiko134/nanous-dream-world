/** The sticker out of the great clock (config/bigben.ts). Same recipe as the others: see stickers.tsx. */
import type { StickerId } from '../config/stickers';
import { cogPath } from '../three/cog';
import { rad, url, type Art } from './stickerKit';
import { Head, star } from './stickersRoad';

const INK = '#2a1408';
const R = { strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
/** three wheels that grip into each other */
const BIG = cogPath(60, 45, 45, 13, 0.18);
const LEFT = cogPath(27, 95, 25.500, 8, 0.27);
const RIGHT = cogPath(92, 96, 25.500, 8, 0.27);
const paw = (x: number, y: number, fill: string) => (
  <g fill={fill}>
    <ellipse cx={x} cy={y + 3.4} rx="5.600" ry="4.600" />
    {[[-6, -2], [-2.2, -5.2], [2.2, -5.2], [6, -2]].map(([a, b]) => (
      <ellipse key={a} cx={x + a} cy={y + b} rx="1.900" ry="2.500" />
    ))}
  </g>
);

export const CLOCK_ART: Partial<Record<StickerId, Art>> = {
  teamCog: (g) => ({
    defs: (
      <>
        {rad(g('a'), [[0, '#fff3b8'], [0.55, '#ffc53f'], [1, '#e08a1e']])}
        {rad(g('b'), [[0, '#ffd9ea'], [0.6, '#ff86b8'], [1, '#d14b8a']])}
        {rad(g('c'), [[0, '#ded2ff'], [0.6, '#a98bff'], [1, '#6d4fd0']])}
        {rad(g('d'), [[0, '#6a4bc4'], [1, '#2c1a70']])}
      </>
    ),
    edge: (
      <>
        <path d={BIG} />
        <path d={LEFT} />
        <path d={RIGHT} />
      </>
    ),
    art: (
      <g {...R}>
        <path d={LEFT} fill={url(g('b'))} stroke="#7a1c4c" strokeWidth="3" />
        <circle cx="27" cy="95" r="12" fill="#fff2f8" stroke="#7a1c4c" strokeWidth="2.400" />
        {paw(27, 95, '#d14b8a')}
        <path d="M12 86 Q16 77 25 75" stroke="#fff" strokeWidth="3" fill="none" opacity="0.8" />
        <path d={RIGHT} fill={url(g('c'))} stroke="#3a2486" strokeWidth="3" />
        <circle cx="92" cy="96" r="12" fill="#f6f2ff" stroke="#3a2486" strokeWidth="2.400" />
        {paw(92, 96, '#6d4fd0')}
        <path d="M77 87 Q81 78 90 76" stroke="#fff" strokeWidth="3" fill="none" opacity="0.8" />
        <path d={BIG} fill={url(g('a'))} stroke={INK} strokeWidth="3.200" />
        <circle cx="60" cy="45" r="30" fill={url(g('d'))} stroke={INK} strokeWidth="3" />
        <circle cx="60" cy="45" r="33.200" fill="none" stroke="#fff3c0" strokeWidth="1.800" opacity="0.85" />
        <path d="M25 33 Q32 14 50 9" stroke="#fff" strokeWidth="3.600" fill="none" opacity="0.85" />
        <Head x={60} y={49} s={1.12} mood="wild" />
        {star(12, 58, 6, '#fff6c8')}
        {star(108, 62, 5, '#fff6c8')}
        {star(60, 108, 6, '#ffe27a')}
      </g>
    ),
  }),
};
