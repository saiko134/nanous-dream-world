/** Icons only Duddley's house needs: what to wash with and what to play with. */
import { Svg } from '../ui/icons';

const OUT = '#3a2560';
type P = { size?: number; className?: string };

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
    <path d="M24 36c-3-2-4.2-3.4-4.2-5 0-1.3 1-2.2 2.2-2.2.8 0 1.5.5 2 1.2.500-.7 1.2-1.2 2-1.2 1.2 0 2.2.9 2.2 2.2 0 1.6-1.2 3-4.2 5z" fill="url(#g-rose)" />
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
