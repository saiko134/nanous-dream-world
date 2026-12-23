/** What the sticker drawings share: colour runs and comic lettering. */
import type { ReactNode } from 'react';

/** g(name) = a gradient id that belongs to this one sticker on the page */
export type Art = (g: (n: string) => string) => { defs?: ReactNode; edge: ReactNode; art: ReactNode };

export const lin = (id: string, stops: [number, string][], x2 = 0, y2 = 1) => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    {stops.map(([o, c]) => (
      <stop key={o} offset={o} stopColor={c} />
    ))}
  </linearGradient>
);
export const rad = (id: string, stops: [number, string][], cx = 0.4, cy = 0.35, r = 0.7) => (
  <radialGradient id={id} cx={cx} cy={cy} r={r}>
    {stops.map(([o, c]) => (
      <stop key={o} offset={o} stopColor={c} />
    ))}
  </radialGradient>
);
export const url = (id: string) => `url(#${id})`;

/** comic lettering that needs no font: heavy strokes in the game's own typeface */
export const word = (t: string, x: number, y: number, size: number, fill: string, line: string, rot = 0, extra?: object) => (
  <text x={x} y={y} fontSize={size} fontWeight={800} fontFamily="'Baloo 2', sans-serif" textAnchor="middle" fill={fill} stroke={line} strokeWidth={size * 0.17} strokeLinejoin="round" paintOrder="stroke" transform={`rotate(${rot} ${x} ${y})`} {...extra}>
    {t}
  </text>
);
