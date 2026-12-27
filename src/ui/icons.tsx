/**
 * Illustrated icon set. All icons share gradient definitions declared once in
 * <SvgDefs/> so they render with consistent lighting: light from the top-left,
 * dark plum outlines, a soft gloss highlight.
 */
import { cogPath } from '../three/cog';
import type { CSSProperties, ReactNode } from 'react';
import { MOON_ON } from '../config/seasons';
import { SoftHome, SoftLocker, SoftPlay, SoftShop, TabDefs } from './tabIcons';

const OUT = '#3a2560';

export function SvgDefs() {
  const lg = (id: string, stops: [number, string][], x2 = '0', y2 = '1') => (
    <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
      {stops.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  );
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        {MOON_ON && <TabDefs />}
        {lg('g-gold', [
          [0, '#fff4c4'],
          [0.45, '#f6cb72'],
          [1, '#d1932f'],
        ])}
        {lg('g-gold-deep', [
          [0, '#f6cb72'],
          [1, '#a46f22'],
        ])}
        {lg('g-rose', [
          [0, '#ffd2e3'],
          [0.5, '#f78db3'],
          [1, '#d9567f'],
        ])}
        {lg('g-lav', [
          [0, '#e8deff'],
          [0.5, '#a891ef'],
          [1, '#6a53c6'],
        ])}
        {lg('g-mint', [
          [0, '#dcfff3'],
          [0.5, '#6dd6b7'],
          [1, '#2f9d7f'],
        ])}
        {lg('g-sky', [
          [0, '#e0f2ff'],
          [0.5, '#7fc0f7'],
          [1, '#3f86d0'],
        ])}
        {lg('g-cream', [
          [0, '#ffffff'],
          [1, '#f3dfc2'],
        ])}
        {lg('g-bord', [
          [0, '#e07a95'],
          [0.5, '#b33d5e'],
          [1, '#7a1834'],
        ])}
        {lg('g-silver', [
          [0, '#ffffff'],
          [0.5, '#d6d3e6'],
          [1, '#9a95b8'],
        ])}
        {lg('g-bronze', [
          [0, '#ffd9b8'],
          [0.5, '#e7a272'],
          [1, '#b06a3c'],
        ])}
        {lg('g-box', [
          [0, '#f6d3a4'],
          [1, '#c98f55'],
        ])}
        {lg('g-night', [
          [0, '#6a55c9'],
          [1, '#2a1f63'],
        ])}
        <radialGradient id="g-gloss" cx="0.35" cy="0.25" r="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="g-portal" cx="0.5" cy="0.55" r="0.55">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.35" stopColor="#ffc6e0" />
          <stop offset="1" stopColor="#8c6ae6" />
        </radialGradient>
      </defs>
    </svg>
  );
}

type IconProps = { size?: number; className?: string; style?: CSSProperties };

export function Svg({ size = 28, className, style, children, vb = 48 }: IconProps & { children: ReactNode; vb?: number }) {
  return (
    <svg width={size} height={size} viewBox={`0 0 ${vb} ${vb}`} className={className} style={style} aria-hidden>
      {children}
    </svg>
  );
}

const Gloss = ({ cx = 18, cy = 15, rx = 9, ry = 5 }) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#g-gloss)" opacity="0.85" />;

export const CoinIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="24" cy="26" r="19" fill="#a46f22" />
    <circle cx="24" cy="24" r="19" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.2" />
    <circle cx="24" cy="24" r="13.5" fill="none" stroke="#c98a2d" strokeWidth="2.4" opacity="0.8" />
    <path d="M27.5 15.5a9 9 0 1 0 6 13 7.3 7.3 0 1 1-6-13z" fill="#fff7d6" stroke="#b07a22" strokeWidth="1.4" />
    <path d="M18 18l1 2.4 2.5.3-1.9 1.6.6 2.5-2.2-1.4-2.2 1.4.6-2.5-1.9-1.6 2.5-.3z" fill="#fff7d6" />
    <Gloss cx={17} cy={13} rx={8} ry={4} />
  </Svg>
);

const COG = cogPath(24, 24, 21, 9, 0.22);
/** a cog of the great clock */
export const CogIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d={COG} fill="url(#g-gold)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <circle cx="24" cy="24" r="11.5" fill="none" stroke="#fff0bd" strokeWidth="2" opacity="0.75" />
    <circle cx="24" cy="24" r="6.5" fill="#6a3fb5" stroke={OUT} strokeWidth="2.2" />
    <path d="M11 17q4-7 11-8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.75" />
  </Svg>
);

export const TrophyIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 9h24v8c0 8-5 13-12 13S12 25 12 17z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M12 12H6.5c0 7 3 10 7.5 10.5M36 12h5.5c0 7-3 10-7.5 10.5" fill="none" stroke={OUT} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M12 12H6.5c0 7 3 10 7.5 10.5M36 12h5.5c0 7-3 10-7.5 10.5" fill="none" stroke="#f6cb72" strokeWidth="1.2" strokeLinecap="round" />
    <rect x="21" y="29" width="6" height="6" fill="url(#g-gold-deep)" stroke={OUT} strokeWidth="2" />
    <rect x="14" y="34" width="20" height="8" rx="2.5" fill="url(#g-bord)" stroke={OUT} strokeWidth="2.2" />
    <path d="M24 13.5l1.6 3.4 3.7.4-2.8 2.5.8 3.6L24 21.6l-3.3 1.8.8-3.6-2.8-2.5 3.7-.4z" fill="#fffbe6" />
    <Gloss cx={18} cy={13} rx={5} ry={3} />
  </Svg>
);

export const GearIcon = (p: IconProps) => (
  <Svg {...p}>
    <path
      d="M21 5h6l1 5 4 2 4.5-2.7 4.2 4.2L38 18l2 4 5 1v6l-5 1-2 4 2.7 4.5-4.2 4.2L32 40l-4 2-1 5h-6l-1-5-4-2-4.5 2.7-4.2-4.2L10 34l-2-4-5-1v-6l5-1 2-4-2.7-4.5 4.2-4.2L16 12l4-2z"
      fill="url(#g-lav)"
      stroke={OUT}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <circle cx="24" cy="26" r="7.5" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.2" />
    <Gloss cx={17} cy={12} rx={8} ry={4} />
  </Svg>
);

export const PodiumIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="17" y="13" width="14" height="30" rx="2" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.2" />
    <rect x="4" y="22" width="13" height="21" rx="2" fill="url(#g-silver)" stroke={OUT} strokeWidth="2.2" />
    <rect x="31" y="27" width="13" height="16" rx="2" fill="url(#g-bronze)" stroke={OUT} strokeWidth="2.2" />
    <text x="24" y="29" textAnchor="middle" fontFamily="Baloo 2" fontWeight="800" fontSize="13" fill="#7a5016">
      1
    </text>
    <path d="M24 3l1.6 3.3 3.6.5-2.6 2.5.6 3.6L24 11.2l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="url(#g-gold)" stroke={OUT} strokeWidth="1.4" />
  </Svg>
);

export const BrushIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M40.5 5.5c2 2 1.6 4.6-.3 7L25 30l-7-7L35 7c2-1.800 4-3 5.500-1.500z" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M18 23l7 7-3.500 3.500-7-7z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M14.500 26.500l7 7c-1 7-7.500 9.500-16 8.500 3-2.500 2.500-5 3-8.500.5-3.800 3-6.500 6-7z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
  </Svg>
);

export const LockIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke={OUT} strokeWidth="6" />
    <path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke="url(#g-gold)" strokeWidth="3" />
    <rect x="9" y="21" width="30" height="22" rx="5" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" />
    <circle cx="24" cy="30" r="3.4" fill={OUT} />
    <rect x="22.5" y="31" width="3" height="6" rx="1.4" fill={OUT} />
    <Gloss cx={17} cy={25} rx={6} ry={2.5} />
  </Svg>
);

export const CheckIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="24" cy="24" r="19" fill="url(#g-mint)" stroke="#165c49" strokeWidth="2.4" />
    <path d="M14 24.5l7 7 13-14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <Gloss cx={17} cy={14} rx={8} ry={4} />
  </Svg>
);

export const StarIcon = (p: IconProps & { empty?: boolean }) => (
  <Svg {...p}>
    <path
      d="M24 4l5.7 11.8 13 1.8-9.4 9.1 2.3 12.9L24 33.5l-11.6 6.1 2.3-12.9-9.4-9.1 13-1.8z"
      fill={p.empty ? '#4a3a8c' : 'url(#g-gold)'}
      stroke={OUT}
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {!p.empty && <Gloss cx={20} cy={16} rx={6} ry={3} />}
  </Svg>
);

/** the star of a favourite game (empty: not one yet) */
export const FavIcon = ({ on, size = 24 }: { on: boolean; size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
    <path
      d="M24 9l4.6 9.6 10.6 1.4-7.700 7.300 1.900 10.500L24 32.700l-9.400 5.100 1.900-10.500-7.700-7.300 10.600-1.400z"
      fill={on ? '#ffd84d' : 'rgba(255,255,255,0.16)'}
      stroke={on ? '#ffd84d' : 'rgba(255,255,255,0.8)'}
      strokeWidth={on ? 7 : 4}
      strokeLinejoin="round"
    />
    {on && <path d="M24 11.500l3.800 8 8.800 1.100" fill="none" stroke="#fff6c4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
    {on && <path d="M16 36.500l8-4.400 8 4.400" fill="none" stroke="#f0a92a" strokeWidth="3.400" strokeLinecap="round" strokeLinejoin="round" />}
  </svg>
);

export const WandIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M8 42L29 21" stroke={OUT} strokeWidth="8" strokeLinecap="round" />
    <path d="M8 42L29 21" stroke="url(#g-bord)" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M10.5 39.5l3 -3" stroke="#f6cb72" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M34 4l2.6 6.3 6.8.6-5.2 4.4 1.6 6.6L34 18.4l-5.8 3.5 1.6-6.6-5.2-4.4 6.8-.6z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
    <circle cx="44" cy="26" r="2" fill="#fff6c8" />
    <circle cx="22" cy="8" r="1.6" fill="#fff6c8" />
  </Svg>
);

/** a light bulb with cat ears: Dudley has an idea */
export const BulbIcon = ({ lit, ...p }: IconProps & { lit?: boolean }) => (
  <Svg {...p}>
    {lit && <path d="M24 0.8v3.4M5.4 8.4l2.6 2.2M42.6 8.4L40 10.6M1.6 24.6H5M43 24.6h3.4" stroke="#ff9d1c" strokeWidth="2.8" strokeLinecap="round" />}
    <path d="M12.6 15.6L11.4 5.8c-.1-1.2 1.1-1.9 2-1.2l7.4 5.2h6.4l7.4-5.2c.9-.7 2.1 0 2 1.2l-1.2 9.8" fill={lit ? '#ffd44f' : '#fff3c9'} stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M24 9.4c-8 0-13.6 5.7-13.6 13 0 4.8 2.4 8 5 10.6 1.5 1.5 2.2 2.9 2.2 4.600h12.800c0-1.7.7-3.1 2.2-4.6 2.6-2.6 5-5.8 5-10.6 0-7.3-5.6-13-13.6-13z" fill={lit ? '#ffe371' : '#fffbe9'} stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M15.2 20c.6-3 2.7-5.2 5.5-6" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="19.2" cy="23.6" r="1.9" fill={OUT} />
    <circle cx="28.8" cy="23.6" r="1.9" fill={OUT} />
    <path d="M21.4 27.600c.9 1.1 1.9 1.1 2.6 0 .7 1.1 1.7 1.1 2.6 0" stroke={OUT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M17.8 37.600h12.400v4.200c0 2.6-2.2 4.6-4.8 4.600h-2.800c-2.6 0-4.8-2-4.8-4.600z" fill="#b9a7d6" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M18 41.600h12" stroke={OUT} strokeWidth="1.8" />
  </Svg>
);

export const PauseIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="12" y="10" width="9" height="28" rx="3.5" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.2" />
    <rect x="27" y="10" width="9" height="28" rx="3.5" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.2" />
  </Svg>
);

export const PlayIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15 9.5c0-2 2.2-3.2 3.9-2.1l20 13.4c1.5 1 1.5 3.3 0 4.3l-20 13.4c-1.7 1.1-3.9-.1-3.9-2.1z" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
  </Svg>
);

export const UndoIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M14 20h15a9 9 0 0 1 0 18h-9" fill="none" stroke={OUT} strokeWidth="8" strokeLinecap="round" />
    <path d="M14 20h15a9 9 0 0 1 0 18h-9" fill="none" stroke="url(#g-cream)" strokeWidth="4" strokeLinecap="round" />
    <path d="M18 9L7 20l11 11z" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
  </Svg>
);

export const RestartIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M37 24a13 13 0 1 1-4-9.4" fill="none" stroke={OUT} strokeWidth="8" strokeLinecap="round" />
    <path d="M37 24a13 13 0 1 1-4-9.4" fill="none" stroke="url(#g-cream)" strokeWidth="4" strokeLinecap="round" />
    <path d="M38 6v13H25z" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
  </Svg>
);

export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M13 13l22 22M35 13L13 35" stroke={OUT} strokeWidth="9" strokeLinecap="round" />
    <path d="M13 13l22 22M35 13L13 35" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
  </Svg>
);

export const BackIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M30 9L15 24l15 15" fill="none" stroke={OUT} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M30 9L15 24l15 15" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const EditIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10 38l2-9L31 10l7 7-19 19z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M27 14l7 7" stroke={OUT} strokeWidth="2.4" />
    <path d="M31 10l3-3 7 7-3 3z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M10 38l2-9 7 7z" fill="url(#g-cream)" stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
  </Svg>
);

export const MapIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 11l12-4 14 4 12-4v30l-12 4-14-4-12 4z" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M17 7v30M31 11v30" stroke="#d9c3a2" strokeWidth="2" />
    <path d="M10 32c5-2 6-8 12-8s7-6 13-8" fill="none" stroke="#e4638f" strokeWidth="2.4" strokeDasharray="3 3" strokeLinecap="round" />
    <path d="M36 9c-3 0-5 2.2-5 5 0 4 5 9 5 9s5-5 5-9c0-2.8-2-5-5-5z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2" />
    <circle cx="36" cy="14" r="1.8" fill="#fff" />
  </Svg>
);

export const MusicIcon = (p: IconProps & { off?: boolean }) => (
  <Svg {...p}>
    <path d="M18 34V12l20-5v23" fill="none" stroke={OUT} strokeWidth="3.4" strokeLinejoin="round" />
    <ellipse cx="13" cy="35" rx="6.5" ry="5" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.2" />
    <ellipse cx="33" cy="31" rx="6.5" ry="5" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.2" />
    {p.off && <path d="M8 8l32 32" stroke="#b33d5e" strokeWidth="4.5" strokeLinecap="round" />}
  </Svg>
);

export const SoundIcon = (p: IconProps & { off?: boolean }) => (
  <Svg {...p}>
    <path d="M7 18h8l11-9v30l-11-9H7z" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    {!p.off && <path d="M32 17c3 4 3 10 0 14M37 12c6 7 6 17 0 24" fill="none" stroke={OUT} strokeWidth="3" strokeLinecap="round" />}
    {p.off && <path d="M32 18l10 12M42 18L32 30" stroke="#b33d5e" strokeWidth="4" strokeLinecap="round" />}
  </Svg>
);

export const VibrateIcon = (p: IconProps & { off?: boolean }) => (
  <Svg {...p}>
    <rect x="15" y="6" width="18" height="36" rx="4" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" />
    <rect x="19" y="11" width="10" height="22" rx="2" fill="#e8deff" />
    {!p.off && <path d="M9 16l-3 4 3 4-3 4 3 4M39 16l3 4-3 4 3 4-3 4" fill="none" stroke={OUT} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
    {p.off && <path d="M6 8l36 32" stroke="#b33d5e" strokeWidth="4" strokeLinecap="round" />}
  </Svg>
);

export const ShapesIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="15" cy="15" r="8" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.2" />
    <path d="M33 6l9 15H24z" fill="url(#g-sky)" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <rect x="7" y="27" width="15" height="15" rx="3" fill="url(#g-mint)" stroke={OUT} strokeWidth="2.2" />
    <path d="M33 26l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
  </Svg>
);

export const ClockIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="24" cy="26" r="17" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.4" />
    <path d="M24 16v10l7 4" fill="none" stroke={OUT} strokeWidth="3" strokeLinecap="round" />
    <rect x="19" y="3" width="10" height="5" rx="2" fill="url(#g-gold)" stroke={OUT} strokeWidth="2" />
  </Svg>
);

export const BoxIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 17l18-8 18 8v19l-18 8-18-8z" fill="url(#g-box)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M6 17l18 8 18-8M24 25v19" fill="none" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M15 13l18 8v6" fill="none" stroke="#f4e3c8" strokeWidth="3.4" />
  </Svg>
);

/** a tube with three colours (Color Sort) */
export const TubeIcon = (p: IconProps) => (
  <Svg {...p}>
    <g transform="rotate(14 24 24)">
      <path d="M15 9h18v24a9 9 0 0 1-18 0z" fill="#fff" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M17 16h14v7H17z" fill="#ffd23f" />
      <path d="M17 23h14v7H17z" fill="#ff6f9d" />
      <path d="M17 30h14v3a7 7 0 0 1-14 0z" fill="#4bb0ff" />
      <rect x="12" y="5" width="24" height="6" rx="3" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" />
      <path d="M20 18v14" stroke="#fff" strokeOpacity="0.6" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  </Svg>
);

export const HeartIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M24 41C10 31 5 24 5 16.5 5 10 10 6 15.5 6c3.7 0 6.6 2 8.5 5 1.9-3 4.8-5 8.5-5C38 6 43 10 43 16.5 43 24 38 31 24 41z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" />
    <Gloss cx={14} cy={14} rx={5} ry={3} />
  </Svg>
);

export const CrownIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 16l9 9 9-15 9 15 9-9-4 24H10z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <rect x="10" y="36" width="28" height="6" rx="2" fill="url(#g-gold-deep)" stroke={OUT} strokeWidth="2.2" />
    <circle cx="24" cy="29" r="3" fill="#e0244e" stroke={OUT} strokeWidth="1.4" />
    <circle cx="6" cy="15" r="3" fill="#fff8ef" stroke={OUT} strokeWidth="1.6" />
    <circle cx="24" cy="9" r="3" fill="#fff8ef" stroke={OUT} strokeWidth="1.6" />
    <circle cx="42" cy="15" r="3" fill="#fff8ef" stroke={OUT} strokeWidth="1.6" />
  </Svg>
);

export const ZoomIcon = (p: IconProps & { out?: boolean }) => (
  <Svg {...p}>
    <circle cx="21" cy="21" r="13" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.6" />
    <path d="M31 31l10 10" stroke={OUT} strokeWidth="7" strokeLinecap="round" />
    <path d="M31 31l10 10" stroke="url(#g-gold)" strokeWidth="3.4" strokeLinecap="round" />
    <path d={p.out ? 'M15 21h12' : 'M15 21h12M21 15v12'} stroke={OUT} strokeWidth="3.4" strokeLinecap="round" />
  </Svg>
);

export const CameraIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="13" width="38" height="27" rx="6" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" />
    <path d="M16 13l3-5h10l3 5" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <circle cx="24" cy="26" r="8.5" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.4" />
    <circle cx="24" cy="26" r="4" fill="url(#g-lav)" />
  </Svg>
);

export const InfoIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="24" cy="24" r="19" fill="url(#g-sky)" stroke={OUT} strokeWidth="2.4" />
    <circle cx="24" cy="14.5" r="3" fill="#fff" />
    <rect x="21" y="20" width="6" height="15" rx="3" fill="#fff" />
  </Svg>
);

export const SparkleIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M24 3c1.5 10 5 13.5 15 15-10 1.5-13.5 5-15 15-1.5-10-5-13.5-15-15 10-1.5 13.5-5 15-15z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
    <path d="M38 31c.7 4.4 2.2 6 6.5 6.6-4.3.7-5.8 2.2-6.5 6.6-.7-4.4-2.2-5.9-6.5-6.6 4.3-.6 5.8-2.2 6.5-6.6z" fill="url(#g-rose)" stroke={OUT} strokeWidth="1.6" />
  </Svg>
);

export const MoonIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M30 5a19 19 0 1 0 13 28A16 16 0 1 1 30 5z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <circle cx="16" cy="25" r="2" fill="#e8b04e" />
    <circle cx="23" cy="35" r="2.6" fill="#e8b04e" />
  </Svg>
);

export const CloudIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M13 38a9.5 9.5 0 0 1-1.6-18.9A13 13 0 0 1 36.200 17.600 10.300 10.300 0 0 1 35 38z" fill="url(#g-sky)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M17 17.500a8 8 0 0 1 7-4.500" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.85" />
    <path d="M24 34.500s-7-4-7-8.300c0-3.400 4.600-4.600 7-1.400 2.400-3.200 7-2 7 1.400 0 4.300-7 8.300-7 8.300z" fill="url(#g-rose)" stroke="#fff" strokeWidth="1.800" strokeLinejoin="round" />
  </Svg>
);

export const PlusIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M24 10v28M10 24h28" stroke={OUT} strokeWidth="9" strokeLinecap="round" />
    <path d="M24 10v28M10 24h28" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
  </Svg>
);

export const HangerIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M24 16v-3a4 4 0 1 1 4 4" fill="none" stroke={OUT} strokeWidth="3" strokeLinecap="round" />
    <path d="M24 17L5 33c-1.5 1.3-.6 4 1.5 4h35c2.1 0 3-2.7 1.5-4z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
  </Svg>
);

/* ================================================================== */
/* Large illustrated tab icons                                          */
/* ================================================================== */

const DayPlay = (p: IconProps) => (
  <Svg {...p} vb={64}>
    <ellipse cx="32" cy="58" rx="20" ry="3.5" fill="#000" opacity="0.2" />
    <path d="M12 56V30a20 20 0 0 1 40 0v26z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M18 56V31a14 14 0 0 1 28 0v25z" fill="url(#g-portal)" stroke="#a46f22" strokeWidth="2" />
    <path d="M24 36c3-5 13-5 16 1-3-2-9-3-12 1 4-1 8 1 9 4-5-3-10 0-13-6z" fill="#fff" opacity="0.6" />
    <path d="M32 6l3 6.3 6.9 1-5 4.8 1.2 6.8L32 21.6l-6.1 3.3 1.2-6.8-5-4.8 6.9-1z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
    <circle cx="12" cy="18" r="2" fill="#fff6c8" />
    <circle cx="54" cy="22" r="2.4" fill="#fff6c8" />
    <rect x="9" y="53" width="46" height="6" rx="3" fill="url(#g-bord)" stroke={OUT} strokeWidth="2.2" />
  </Svg>
);

const DayHome = (p: IconProps) => (
  <Svg {...p} vb={64}>
    <ellipse cx="32" cy="58" rx="21" ry="3.5" fill="#000" opacity="0.2" />
    <rect x="42" y="10" width="7" height="14" rx="2" fill="url(#g-bord)" stroke={OUT} strokeWidth="2.2" />
    <path d="M12 29v24c0 2 1.5 3.4 3.4 3.4h33.2c2 0 3.4-1.5 3.4-3.4V29L32 13z" fill="url(#g-cream)" stroke={OUT} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M7 31.5L30 11.4a3 3 0 0 1 4 0l23 20.1" fill="none" stroke={OUT} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7 31.5L30 11.4a3 3 0 0 1 4 0l23 20.1" fill="none" stroke="url(#g-rose)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M21 56V42a11 11 0 0 1 22 0v14z" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M25.2 56V41.5l.4-7.3 4.2 3.5a9 9 0 0 1 4.4 0l4.2-3.5.4 7.3V56z" fill="#241a38" />
    <circle cx="28.9" cy="44" r="1.9" fill="#ffd873" />
    <circle cx="35.1" cy="44" r="1.9" fill="#ffd873" />
    <path d="M15.5 32.5l5-4.3" stroke="#fff" strokeWidth="2.2" opacity="0.8" strokeLinecap="round" />
  </Svg>
);

const DayLocker = (p: IconProps) => (
  <Svg {...p} vb={64}>
    <ellipse cx="32" cy="58" rx="22" ry="3.5" fill="#000" opacity="0.2" />
    <rect x="10" y="8" width="44" height="48" rx="6" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.6" />
    <path d="M10 14a6 6 0 0 1 6-6h16v48H16a6 6 0 0 1-6-6z" fill="#3e2f86" stroke={OUT} strokeWidth="2.2" />
    <path d="M14 16h16" stroke="url(#g-gold)" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M20 16v3" stroke="#c8bcf2" strokeWidth="1.6" />
    <path d="M14.5 23l5.5-4 5.5 4-1.5 2v14h-8V25z" fill="url(#g-rose)" stroke={OUT} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M32 8h16a6 6 0 0 1 6 6v36a6 6 0 0 1-6 6H32" fill="none" />
    <path d="M33 11l17-4v52l-17-3z" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <circle cx="37" cy="33" r="2.6" fill="url(#g-gold)" stroke={OUT} strokeWidth="1.4" />
    <path d="M38 16l8-2" stroke="#fff" strokeWidth="2" opacity="0.6" strokeLinecap="round" />
    <path d="M44 42l1.4 2.9 3.2.5-2.3 2.2.5 3.2-2.8-1.5-2.8 1.5.5-3.2-2.3-2.2 3.2-.5z" fill="#fff6c8" />
  </Svg>
);

const DayShop = (p: IconProps) => (
  <Svg {...p} vb={64}>
    <ellipse cx="32" cy="58" rx="20" ry="3.5" fill="#000" opacity="0.2" />
    <path d="M22 20v-4a10 10 0 0 1 20 0v4" fill="none" stroke={OUT} strokeWidth="6" strokeLinecap="round" />
    <path d="M22 20v-4a10 10 0 0 1 20 0v4" fill="none" stroke="url(#g-gold)" strokeWidth="3" strokeLinecap="round" />
    <path d="M10 22c0-2 1.4-3 3-3h38c1.6 0 3 1 3 3l-3 31c-.2 2-1.8 3.5-3.8 3.5H16.8c-2 0-3.6-1.5-3.8-3.5z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M12 27h40" stroke="#fff" strokeWidth="2" opacity="0.5" />
    <path d="M32 48c-8-5.6-11-9.5-11-13.6 0-3.6 2.7-5.9 5.8-5.9 2.2 0 4 1.2 5.2 3 1.2-1.8 3-3 5.2-3 3.1 0 5.8 2.3 5.8 5.9 0 4.1-3 8-11 13.6z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.2" />
    <ellipse cx="27.5" cy="34" rx="2.6" ry="1.6" fill="#fff" opacity="0.7" />
  </Svg>
);

/** the signs of the navigation bar: softer ones since the season with the moon */
export const TabPlayIcon = MOON_ON ? SoftPlay : DayPlay;
export const TabHomeIcon = MOON_ON ? SoftHome : DayHome;
export const TabLockerIcon = MOON_ON ? SoftLocker : DayLocker;
export const TabShopIcon = MOON_ON ? SoftShop : DayShop;
