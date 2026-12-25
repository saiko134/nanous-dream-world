/** Icons only Dudley's house needs: what to wash with and what to play with. */
import { Svg } from '../ui/icons';

const OUT = '#3a2560';
type P = { size?: number; className?: string };

export const GridIcon = (p: P) => (
  <Svg {...p}>
    {[8, 26].flatMap((x) => [8, 26].map((y) => <rect key={`${x}${y}`} x={x} y={y} width="14" height="14" rx="4.5" fill={x === y ? 'url(#g-rose)' : 'url(#g-gold)'} stroke={OUT} strokeWidth="2.6" />))}
  </Svg>
);
export const SearchIcon = (p: P) => (
  <Svg {...p}>
    <path d="M30 30l10 10" stroke={OUT} strokeWidth="8" strokeLinecap="round" />
    <path d="M30 30l10 10" stroke="#ffb7cf" strokeWidth="3.6" strokeLinecap="round" />
    <circle cx="20" cy="20" r="12.500" fill="#dff2ff" stroke={OUT} strokeWidth="3" />
    <path d="M13 18c1-3 3-5 6-5.500" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
  </Svg>
);
export const SpongeIcon = (p: P) => (
  <Svg {...p}>
    <rect x="7" y="18" width="34" height="20" rx="7" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.4" />
    <path d="M7 25c0-4 3-7 7-7h20c4 0 7 3 7 7v1H7z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <circle cx="16" cy="32" r="1.8" fill="#b9822b" />
    <circle cx="24" cy="33.5" r="1.5" fill="#b9822b" />
    <circle cx="32" cy="31.5" r="2" fill="#b9822b" />
    <circle cx="13" cy="13" r="5" fill="#fff" stroke={OUT} strokeWidth="2" />
    <circle cx="22" cy="9" r="3.4" fill="#fff" stroke={OUT} strokeWidth="2" />
    <circle cx="31" cy="12.5" r="4.4" fill="#fff" stroke={OUT} strokeWidth="2" />
  </Svg>
);
export const ShowerIcon = (p: P) => (
  <Svg {...p}>
    <path d="M38 40V17A11 11 0 0 0 16 17" fill="none" stroke={OUT} strokeWidth="7" strokeLinecap="round" />
    <path d="M38 40V17A11 11 0 0 0 16 17" fill="none" stroke="url(#g-gold)" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M6 25a10 8 0 0 1 20 0z" fill="url(#g-sky)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M9 30l-2 5M16 30v6M23 30l2 5M11 39l-1 4M21 39l1 4" stroke="#5fb1ee" strokeWidth="3" strokeLinecap="round" />
  </Svg>
);
export const TowelIcon = (p: P) => (
  <Svg {...p}>
    <rect x="7" y="25" width="34" height="13" rx="5" fill="url(#g-mint)" stroke={OUT} strokeWidth="2.4" />
    <rect x="9" y="13" width="30" height="13" rx="5" fill="url(#g-mint)" stroke={OUT} strokeWidth="2.4" />
    <path d="M14 14v11M34 14v11M12.5 26v11.5M35.5 26v11.5" stroke="#fff" strokeWidth="3" opacity="0.9" />
    <path d="M24 36c-3-2-4.2-3.4-4.2-5 0-1.3 1-2.2 2.2-2.2.8 0 1.5.5 2 1.2.5-.7 1.2-1.2 2-1.2 1.2 0 2.2.9 2.2 2.2 0 1.6-1.2 3-4.2 5z" fill="url(#g-rose)" />
  </Svg>
);
export const BallIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="24" cy="24" r="17" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" />
    <path d="M9 18c10-2 21 4 26 17M13 12c10 0 22 9 26 20M8 27c6 0 14 5 17 13M22 8c8 2 16 9 18 17" fill="none" stroke="#fff" strokeWidth="2.2" opacity="0.8" strokeLinecap="round" />
  </Svg>
);
export const FeatherIcon = (p: P) => (
  <Svg {...p}>
    <path d="M40 5L26 19" stroke={OUT} strokeWidth="3" strokeLinecap="round" />
    <path d="M27 18c-9-3-19 5-20 24 10-1 20-6 22-14z" fill="url(#g-sky)" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M27 19c1 8-3 18-13 24 13 1 22-7 22-18 0-4-4-7-9-6z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M26 21C22 29 17 36 11 40M29 23c0 7-4 13-9 18" stroke="#fff" strokeWidth="1.8" opacity="0.85" fill="none" strokeLinecap="round" />
    <circle cx="28" cy="18" r="4" fill="url(#g-gold)" stroke={OUT} strokeWidth="2" />
  </Svg>
);
export const DotIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="16" cy="33" r="11" fill="#ff3d5e" opacity="0.22" />
    <circle cx="16" cy="33" r="6.5" fill="#ff4a68" opacity="0.6" />
    <circle cx="16" cy="33" r="3.4" fill="#fff" />
    <path d="M19 30L31 18" stroke="#ff4a68" strokeWidth="2.2" strokeDasharray="1.5 4" strokeLinecap="round" />
    <rect x="25.5" y="6.5" width="19" height="10" rx="4" transform="rotate(-45 35 11.5)" fill="url(#g-silver)" stroke={OUT} strokeWidth="2.4" />
    <circle cx="36" cy="11" r="2.2" fill="#ff4a68" stroke={OUT} strokeWidth="1.4" />
  </Svg>
);
export const CartonIcon = (p: P) => (
  <Svg {...p}>
    <path d="M12 21l-1.5-9 6.5 4.2h14L37.5 12 36 21z" fill="#241a38" stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
    <path d="M7 20h34v18c0 1.7-1.3 3-3 3H10c-1.7 0-3-1.3-3-3z" fill="url(#g-box)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M7 20L3 26h11l5-6zM41 20l4 6H34l-5-6z" fill="#e9bf8c" stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
    <circle cx="20" cy="17.5" r="1.9" fill="#ffd873" />
    <circle cx="28" cy="17.5" r="1.9" fill="#ffd873" />
    <ellipse cx="24" cy="34.5" rx="3.2" ry="2.6" fill="#8a5a34" />
    <circle cx="19.8" cy="31.5" r="1.4" fill="#8a5a34" />
    <circle cx="22.6" cy="29.5" r="1.4" fill="#8a5a34" />
    <circle cx="25.6" cy="29.5" r="1.4" fill="#8a5a34" />
    <circle cx="28.3" cy="31.5" r="1.4" fill="#8a5a34" />
  </Svg>
);
export const PawIcon = (p: P) => (
  <Svg {...p}>
    <path d="M24 23c6 0 11 5.5 11 11 0 4.5-3.5 6.5-6 6-2-.4-3-1-5-1s-3 .6-5 1c-2.5.5-6-1.5-6-6 0-5.5 5-11 11-11z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" />
    <ellipse cx="11" cy="21" rx="4" ry="5.2" transform="rotate(-24 11 21)" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.2" />
    <ellipse cx="19" cy="13" rx="4.2" ry="5.6" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.2" />
    <ellipse cx="29" cy="13" rx="4.2" ry="5.6" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.2" />
    <ellipse cx="37" cy="21" rx="4" ry="5.2" transform="rotate(24 37 21)" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.2" />
  </Svg>
);
export const GiftIcon = (p: P) => (
  <Svg {...p}>
    <rect x="8" y="21" width="32" height="20" rx="3" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" />
    <rect x="5" y="14" width="38" height="9" rx="3" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" />
    <path d="M20.5 14h7v27h-7z" fill="url(#g-gold)" stroke={OUT} strokeWidth="1.8" />
    <path d="M24 14c-3-8-12-9-13-4.5-.8 3.5 6 4.5 13 4.5zM24 14c3-8 12-9 13-4.5.8 3.5-6 4.5-13 4.5z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
  </Svg>
);
export const DreamIcon = (p: P) => (
  <Svg {...p}>
    <path d="M13 36a8 8 0 0 1-1-15.9A11 11 0 0 1 32.5 15 9 9 0 0 1 37 32a9 9 0 0 1-3 4z" fill="#fff" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M24 14.5l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="url(#g-gold)" stroke={OUT} strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="13" cy="41" r="2.6" fill="#fff" stroke={OUT} strokeWidth="1.8" />
  </Svg>
);
export const LampIcon = (p: P) => (
  <Svg {...p}>
    <path d="M24 3v7" stroke={OUT} strokeWidth="3" strokeLinecap="round" />
    <path d="M19 10h10l10 17H9z" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M17 27a7 7 0 0 0 14 0z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.2" />
    <path d="M12 35l-3 5M24 38v6M36 35l3 5" stroke="#f6cb72" strokeWidth="3" strokeLinecap="round" />
  </Svg>
);

/* ---------------- decorating ---------------- */

export const SofaIcon = (p: P) => (
  <Svg {...p}>
    <path d="M10 24v-7a7 7 0 0 1 7-7h14a7 7 0 0 1 7 7v7" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M24 11v14" stroke={OUT} strokeWidth="1.8" opacity="0.5" />
    <rect x="11" y="23" width="26" height="9" rx="3" fill="#fff" stroke={OUT} strokeWidth="2.2" />
    <path d="M5 25a4.5 4.5 0 0 1 9 0v6h20v-6a4.5 4.5 0 0 1 9 0v9a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M11 38v4M37 38v4" stroke={OUT} strokeWidth="3.4" strokeLinecap="round" />
  </Svg>
);
export const TurnIcon = (p: P) => (
  <Svg {...p}>
    <path d="M39 24a15 15 0 1 1-5-11.2" fill="none" stroke={OUT} strokeWidth="8.5" strokeLinecap="round" />
    <path d="M38 4v13H25z" fill={OUT} stroke={OUT} strokeWidth="5" strokeLinejoin="round" />
    <path d="M39 24a15 15 0 1 1-5-11.2" fill="none" stroke="url(#g-gold)" strokeWidth="4.6" strokeLinecap="round" />
    <path d="M38 4v13H25z" fill="url(#g-gold)" stroke="url(#g-gold)" strokeWidth="1.5" strokeLinejoin="round" />
  </Svg>
);
const Arrows = ({ out }: { out?: boolean }) => {
  const d = out ? 'M29 19L41 7M31 7h10v10M19 29L7 41M7 31v10h10' : 'M41 7L29 19M29 9v10h10M7 41l12-12M19 39V29H9';
  return (
    <>
      <path d={d} fill="none" stroke={OUT} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={out ? 'url(#g-mint)' : 'url(#g-sky)'} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
};
export const BiggerIcon = (p: P) => (
  <Svg {...p}>
    <Arrows out />
  </Svg>
);
export const SmallerIcon = (p: P) => (
  <Svg {...p}>
    <Arrows />
  </Svg>
);
export const PowerIcon = ({ on, ...p }: P & { on?: boolean }) => (
  <Svg {...p}>
    <circle cx="24" cy="24" r="18" fill={on ? 'url(#g-gold)' : '#d9cfe6'} stroke={OUT} strokeWidth="2.4" />
    <path d="M24 12v12M16.5 17a10.5 10.5 0 1 0 15 0" fill="none" stroke={OUT} strokeWidth="3.6" strokeLinecap="round" />
  </Svg>
);
export const AwayIcon = (p: P) => (
  <Svg {...p}>
    <path d="M7 22h34v17a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z" fill="url(#g-gold-deep)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M7 22l-3 7h11l4-7M41 22l3 7H33l-4-7" fill="#ffe0a3" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M24 4v13M18 12l6 7 6-7" fill="none" stroke={OUT} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M24 4v13M18 12l6 7 6-7" fill="none" stroke="url(#g-rose)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
export const RollerIcon = (p: P) => (
  <Svg {...p}>
    <path d="M37 12h5v12H24v7" fill="none" stroke={OUT} strokeWidth="6" strokeLinejoin="round" />
    <path d="M37 12h5v12H24v7" fill="none" stroke="#e9dcf7" strokeWidth="2.4" strokeLinejoin="round" />
    <rect x="6" y="6" width="31" height="13" rx="4" fill="url(#g-mint)" stroke={OUT} strokeWidth="2.4" />
    <path d="M12 7v11M20 7v11M28 7v11" stroke="#fff" strokeWidth="2.4" opacity="0.7" />
    <rect x="20" y="30" width="8" height="14" rx="3.5" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" />
  </Svg>
);
export const FlowerIcon = (p: P) => (
  <Svg {...p}>
    <path d="M24 26v17" stroke={OUT} strokeWidth="6" strokeLinecap="round" />
    <path d="M24 26v17" stroke="#58b98f" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M24 39c-8 1-12-3-13-9 7-1 12 2 13 9zM24 41c7 0 11-4 12-10-7 0-11 3-12 10z" fill="url(#g-mint)" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    {[0, 72, 144, 216, 288].map((a) => (
      <circle key={a} cx="24" cy="9.5" r="6.2" transform={`rotate(${a} 24 17)`} fill="url(#g-rose)" stroke={OUT} strokeWidth="2.2" />
    ))}
    <circle cx="24" cy="17" r="5.2" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.2" />
  </Svg>
);
export const BubblesIcon = (p: P) => (
  <Svg {...p}>
    <path d="M30 44l7-15" stroke={OUT} strokeWidth="7" strokeLinecap="round" />
    <path d="M30 44l7-15" stroke="url(#g-rose)" strokeWidth="3.4" strokeLinecap="round" />
    <circle cx="38.5" cy="23.5" r="6" fill="#dff4ff" fillOpacity="0.7" stroke={OUT} strokeWidth="6" />
    <circle cx="38.5" cy="23.5" r="6" fill="none" stroke="url(#g-rose)" strokeWidth="2.8" />
    <circle cx="17" cy="27" r="11.5" fill="url(#g-sky)" fillOpacity="0.55" stroke={OUT} strokeWidth="2.2" />
    <path d="M9.5 26a8 8 0 0 1 6-6.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
    <path d="M22 33.500a8 8 0 0 0 3-4" stroke="#ff9fc6" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <circle cx="27" cy="9.500" r="6" fill="url(#g-sky)" fillOpacity="0.55" stroke={OUT} strokeWidth="2" />
    <path d="M23.300 9a4 4 0 0 1 3-3.200" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" fill="none" />
    <circle cx="8" cy="10" r="3.600" fill="url(#g-sky)" fillOpacity="0.55" stroke={OUT} strokeWidth="1.800" />
  </Svg>
);
export const MouseIcon = (p: P) => (
  <Svg {...p}>
    <path d="M7 34C1 30 3 21 10 21" fill="none" stroke={OUT} strokeWidth="5" strokeLinecap="round" />
    <path d="M7 34C1 30 3 21 10 21" fill="none" stroke="#ff9fc0" strokeWidth="2.200" strokeLinecap="round" />
    <path d="M6 37c0-11 8-18 19-18 10 0 19 9 19 15 0 3-3 4-6 4H9c-2 0-3 0-3-1z" fill="url(#g-silver)" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
    <circle cx="29" cy="19" r="6.500" fill="#ffc4d8" stroke={OUT} strokeWidth="2.400" />
    <circle cx="36" cy="28.500" r="2" fill={OUT} />
    <circle cx="44" cy="34" r="2.400" fill="#ff6f9f" stroke={OUT} strokeWidth="1.400" />
    <path d="M17 19v-7" stroke={OUT} strokeWidth="3.400" strokeLinecap="round" />
    <path d="M17 11c-3-6-11-4-10 1 .600 3.600 6 3.800 10-1zM17 11c3-6 11-4 10 1-.600 3.600-6 3.800-10-1z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.200" strokeLinejoin="round" />
    <circle cx="15" cy="38" r="4" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.200" />
    <circle cx="32" cy="38" r="4" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.200" />
  </Svg>
);
export const RocketIcon = (p: P) => (
  <Svg {...p}>
    <path d="M22 28L10 44" stroke={OUT} strokeWidth="5" strokeLinecap="round" />
    <path d="M22 28L10 44" stroke="#c98f5c" strokeWidth="2.200" strokeLinecap="round" />
    <path d="M17.500 23.500L30 9l9 7.500L27 31.500z" fill="#fff" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
    <path d="M19.800 20.900l9 7.900M24 16l9 7.700M28 11.300l9 7.600" stroke="#ff5f98" strokeWidth="3" />
    <path d="M17.500 23.500L30 9l9 7.500L27 31.500z" fill="none" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
    <path d="M28 7.500L43 3l-2.500 15z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
    <path d="M8 6l1.600 4.400L14 12l-4.400 1.600L8 18l-1.600-4.400L2 12l4.400-1.600zM39 30l1.200 3.300L43.500 34.500l-3.300 1.200L39 39l-1.200-3.300-3.300-1.200 3.300-1.200z" fill="#ffe07a" stroke={OUT} strokeWidth="1.600" strokeLinejoin="round" />
  </Svg>
);
export const BossIcon = (p: P) => (
  <Svg {...p}>
    <path d="M11 17C2 15 2 6 8 3c-1 6 3 8 9 8zM37 17c9-2 9-11 3-14 1 6-3 8-9 8z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M8 27c0-10 7-16 16-16s16 6 16 16-6 17-16 17S8 37 8 27z" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" />
    <path d="M12 21l9 4.500M36 21l-9 4.500" stroke={OUT} strokeWidth="3.200" strokeLinecap="round" />
    <circle cx="17" cy="27.500" r="4.200" fill="#fff" stroke={OUT} strokeWidth="2" />
    <circle cx="31" cy="27.500" r="4.200" fill="#fff" stroke={OUT} strokeWidth="2" />
    <path d="M15.500 26l3 3M18.500 26l-3 3M29.500 26l3 3M32.500 26l-3 3" stroke="#ff4f8f" strokeWidth="1.800" strokeLinecap="round" />
    <path d="M17 37.500c4 2.600 10 2.600 14 0" fill="none" stroke={OUT} strokeWidth="2.600" strokeLinecap="round" />
    <path d="M19 37.800l1.600 3 1.700-2.300M29 37.800l-1.600 3-1.700-2.300" fill="#fff" stroke={OUT} strokeWidth="1.300" strokeLinejoin="round" />
    <path d="M24 11v7" stroke="#fff" strokeWidth="1.800" strokeDasharray="2.200 2" opacity="0.8" />
  </Svg>
);
export const TreeHouseIcon = (p: P) => (
  <Svg {...p}>
    <path d="M20 44l2-16h5l2 16z" fill="#b97b4a" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M24 3c6 0 9 3 10 7 5 0 9 4 9 9 0 6-5 10-11 10H16C10 29 5 25 5 19c0-5 4-9 9-9 1-4 4-7 10-7z" fill="url(#g-mint)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M15 21l9-8 9 8v9H15z" fill="#ffe0a3" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <circle cx="24" cy="22.5" r="3.4" fill="url(#g-sky)" stroke={OUT} strokeWidth="2" />
    <path d="M11 30h26" stroke={OUT} strokeWidth="4.5" strokeLinecap="round" />
  </Svg>
);
export const WishIcon = (p: P) => (
  <Svg {...p}>
    <rect x="8" y="6" width="28" height="37" rx="5" fill="#fff8ec" stroke={OUT} strokeWidth="2.4" />
    <path d="M20 16h11M20 25h11M20 34h7" stroke="#b9a5cc" strokeWidth="3" strokeLinecap="round" />
    <path d="M12 15.500l2 2 3-4M12 24.500l2 2 3-4" fill="none" stroke="#3aa884" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M36 25l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
  </Svg>
);
export const HandIcon = (p: P) => (
  <Svg {...p}>
    <path
      d="M18 27V9a4 4 0 0 1 8 0v12l12 3c3 .8 4 3 3.5 6l-1.5 9c-.5 3-2.5 5-5.5 5H24c-2.5 0-4.5-1-6-3l-8.5-11c-2.5-3.5 1.5-7 5-4.500z"
      fill="#fff"
      stroke={OUT}
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <path d="M26 21v7M32 23v5" stroke={OUT} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
  </Svg>
);
