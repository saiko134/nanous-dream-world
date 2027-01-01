/** Small drawings of the campaign: what kind of mission it is, the patches of the quilt, the old moth. */
import type { ReactNode } from 'react';
import type { Kind } from './types';

export const SPEAKERS: Record<string, string> = {
  Dudley: '#7a5cd0',
  'Dudley vertelt': '#7a5cd0',
  Mama: '#4668b8',
  Papa: '#c2402f',
  Marigold: '#d9741c',
  Otis: '#5a7a3c',
  Teal: '#1f8f88',
  Wren: '#d0527e',
  Ambrose: '#3c5f96',
  Bobijn: '#8a6a44',
  Stem: '#8a6a44',
  Kapitein: '#80512e',
  Visser: '#b08412',
  Bakker: '#c2607a',
  Ballonnenman: '#a83a5e',
  'De Stilte': '#73808f',
};

const ART: Record<Kind, ReactNode> = {
  walk: <g fill="currentColor"><ellipse cx="17" cy="31" rx="6" ry="5" /><circle cx="10" cy="23.500" r="2.800" /><circle cx="15" cy="20.500" r="2.800" /><circle cx="20.500" cy="21" r="2.800" /><ellipse cx="33" cy="20" rx="5.400" ry="4.600" /><circle cx="27" cy="13" r="2.500" /><circle cx="31.500" cy="10.500" r="2.500" /><circle cx="36.800" cy="11.500" r="2.500" /></g>,
  search: <g><path d="M10 38L21 16h6l11 22z" fill="currentColor" opacity=".45" /><path d="M18 8h12l-2 10h-8z" fill="currentColor" /></g>,
  pack: <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"><path d="M8 20h32v18H8z" /><path d="M8 20l6-9h20l6 9M19 27h10" strokeLinecap="round" /></g>,
  quilt: <g><rect x="8" y="8" width="15" height="15" rx="3" fill="currentColor" /><rect x="26" y="8" width="15" height="15" rx="3" fill="currentColor" opacity=".55" /><rect x="8" y="26" width="15" height="15" rx="3" fill="currentColor" opacity=".55" /><rect x="26" y="26" width="15" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="2.600" strokeDasharray="4 3" /></g>,
  flight: <g fill="currentColor"><path d="M6 27c8-2 13-3 18-3s9-9 13-12c4-2 6 1 4 5l-7 9 5 8-4 1-8-6c-7 2-14 3-20 2z" /></g>,
  warm: <path d="M24 40C12 31 7 25 7 18a8.500 8.500 0 0 1 17-3 8.500 8.500 0 0 1 17 3c0 7-5 13-17 22z" fill="currentColor" />,
  shards: <g fill="currentColor"><path d="M8 9l13-1-3 12-9 4z" /><path d="M25 8l15 2-2 12-16-2z" opacity=".6" /><path d="M9 28l9-4 4 6-3 10-10-1z" opacity=".6" /><path d="M22 24l17 2 1 13-17 1 2-9z" /></g>,
  room: <g fill="currentColor"><path d="M7 20h5v8h24v-8h5v18h-5v-3H12v3H7z" /><path d="M15 12h18v13H15z" opacity=".55" /></g>,
  climb: <g fill="currentColor"><rect x="6" y="34" width="14" height="6" rx="2" /><rect x="18" y="24" width="14" height="6" rx="2" opacity=".75" /><rect x="29" y="14" width="13" height="6" rx="2" opacity=".55" /><path d="M14 6l7 8h-4v8h-6v-8H7z" /></g>,
  listen: <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"><path d="M17 36V12l18-4v24" /><ellipse cx="12.500" cy="36" rx="4.500" ry="3.600" fill="currentColor" /><ellipse cx="30.500" cy="32" rx="4.500" ry="3.600" fill="currentColor" /></g>,
  colors: <g fill="currentColor"><path d="M12 8h10v24a5 5 0 0 1-10 0z" opacity=".55" /><path d="M12 20h10v12a5 5 0 0 1-10 0z" /><path d="M27 8h10v24a5 5 0 0 1-10 0z" opacity=".55" /><path d="M27 27h10v5a5 5 0 0 1-10 0z" /></g>,
};
export const KindArt = ({ kind, size = 26 }: { kind: Kind; size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
    {ART[kind]}
  </svg>
);

/** old Bobijn, as he sits on the lamp */
export const MothArt = ({ size = 76 }: { size?: number }) => (
  <svg viewBox="0 0 100 90" width={size} height={size * 0.9} aria-hidden>
    <g stroke="#4a3520" strokeWidth="2.600" strokeLinejoin="round">
      {[1, -1].map((s) => (
        <g key={s} transform={s < 0 ? 'translate(100 0) scale(-1 1)' : undefined}>
          <path d="M48 52C30 54 16 62 20 76c9 9 24 2 29-10z" fill="#a88a60" />
          <path d="M48 46C34 20 16 12 5 18c-5 9 2 30 18 35 10 3 20 1 25-3z" fill="#cdb186" />
          <path d="M16 24l11 2-1 11-12-3z" fill="#7d6aa0" stroke="none" />
          <path d="M30 31l9 5-3 9-10-4z" fill="#b86a4c" stroke="none" />
          <path d="M44 25C40 14 34 9 29 7" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <ellipse cx="50" cy="62" rx="9" ry="18" fill="#8d7350" />
      <path d="M41 44c6 5 12 5 18 0l2 6c-7 6-15 6-22 0z" fill="#8a5fb8" />
      <circle cx="50" cy="33" r="13" fill="#d9c49c" />
      <circle cx="44.500" cy="33" r="5.800" fill="#fffaf0" />
      <circle cx="55.500" cy="33" r="5.800" fill="#fffaf0" />
    </g>
    <circle cx="45" cy="33.500" r="2.600" fill="#2b1a22" />
    <circle cx="55" cy="33.500" r="2.600" fill="#2b1a22" />
    <path d="M47 41c2 1.500 4 1.500 6 0" stroke="#4a3520" strokeWidth="1.800" fill="none" strokeLinecap="round" />
  </svg>
);

/** the pattern in the cloth of a patch */
export function ClothDefs({ id, color, kind }: { id: string; color: string; kind: number }) {
  return (
    <defs>
      <pattern id={`${id}-p`} width="26" height="26" patternUnits="userSpaceOnUse">
        {kind === 1 && <g stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".5"><path d="M5 5v5M2.500 7.500h5M18 16v5M15.500 18.500h5" /></g>}
        {kind === 2 && <g fill="#fff" opacity=".28"><path d="M0 0h13v13H0zM13 13h13v13H13z" /></g>}
      </pattern>
      <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".2" />
        <stop offset=".5" stopColor={color} stopOpacity="0" />
        <stop offset="1" stopColor="#1a0c34" stopOpacity=".34" />
      </linearGradient>
    </defs>
  );
}
export const NeedleArt = () => (
  <g>
    <path d="M0 0L9-46a4.600 4.600 0 0 1 9 2z" fill="#fff8e6" stroke="#8a6a3a" strokeWidth="1.600" strokeLinejoin="round" />
    <ellipse cx="12.600" cy="-41" rx="1.400" ry="3.600" transform="rotate(11 12.600 -41)" fill="#8a6a3a" />
    <path d="M12-43c14-10 22 4 34-5" fill="none" stroke="#ffd36e" strokeWidth="3" strokeLinecap="round" />
  </g>
);
export const ParcelArt = ({ open, size = 44 }: { open?: boolean; size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
    <g stroke="#5a3a1c" strokeWidth="2.400" strokeLinejoin="round">
      <path d="M7 19h34v21a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z" fill="#d9a868" />
      {open ? <path d="M7 19L2 11l15-3 7 8 7-8 15 3-5 8z" fill="#e9c08a" /> : <path d="M5 12h38v8H5z" fill="#e9c08a" />}
      <path d="M21 12h6v31h-6z" fill="#d8455f" />
      {!open && <path d="M24 12c-9 0-12-8-7-9s7 5 7 9c0-4 2-10 7-9s2 9-7 9z" fill="#f26a80" />}
    </g>
  </svg>
);
