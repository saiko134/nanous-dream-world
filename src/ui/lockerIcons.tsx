/** The icons of the Locker: the places where Dudley wears something, and a few buttons. */
import { Svg } from './icons';

const OUT = '#3a2560';
type P = { size?: number; className?: string };

export const HatIcon = (p: P) => (
  <Svg {...p}>
    <path d="M13 33c0-3 .5-15 1.500-21 .3-2 1.500-3 3.500-3 4 0 8 0 12 0 2 0 3.200 1 3.500 3 1 6 1.500 18 1.500 21z" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M13.300 27.500c7 2.500 14.400 2.500 21.400 0l.3 6H13z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.2" strokeLinejoin="round" />
    <ellipse cx="24" cy="35" rx="20" ry="5.500" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" />
    <path d="M18 14c-.6 4-.9 7-1 10" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" fill="none" opacity="0.7" />
  </Svg>
);

export const GlassesIcon = (p: P) => (
  <Svg {...p}>
    <path d="M20 23c2.500-2.500 5.500-2.500 8 0" fill="none" stroke={OUT} strokeWidth="5.500" strokeLinecap="round" />
    <path d="M20 23c2.500-2.500 5.500-2.500 8 0" fill="none" stroke="#f78db3" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M12.500 37C7 33.500 3.500 29.500 3.500 24.500c0-6.500 7-8.500 9.500-3.500 2.500-5 9.500-3 9.500 3.500 0 5-4 9-10 12.500z"
      fill="url(#g-sky)"
      stroke={OUT}
      strokeWidth="6.500"
      strokeLinejoin="round"
    />
    <path
      d="M12.500 37C7 33.500 3.500 29.500 3.500 24.500c0-6.500 7-8.500 9.500-3.500 2.500-5 9.500-3 9.500 3.500 0 5-4 9-10 12.500z"
      fill="url(#g-sky)"
      stroke="#f78db3"
      strokeWidth="2.800"
      strokeLinejoin="round"
    />
    <path
      d="M35.500 37c-6-3.500-10-7.500-10-12.500 0-6.500 7-8.500 9.500-3.500 2.500-5 9.500-3 9.500 3.500 0 5-3.500 9-9 12.500z"
      fill="url(#g-sky)"
      stroke={OUT}
      strokeWidth="6.500"
      strokeLinejoin="round"
    />
    <path
      d="M35.500 37c-6-3.500-10-7.500-10-12.500 0-6.500 7-8.500 9.500-3.500 2.500-5 9.500-3 9.500 3.500 0 5-3.500 9-9 12.500z"
      fill="url(#g-sky)"
      stroke="#f78db3"
      strokeWidth="2.800"
      strokeLinejoin="round"
    />
    <path d="M8.500 23.500l4 4M31.500 23.500l4 4" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" opacity="0.9" />
  </Svg>
);

export const BowIcon = (p: P) => (
  <Svg {...p}>
    <path d="M20 27l-6.500 13 8-2.500 2.500-8zM28 27l6.500 13-8-2.500-2.500-8z" fill="url(#g-bord)" stroke={OUT} strokeWidth="2.200" strokeLinejoin="round" />
    <path d="M22 23C17 14 8.500 9.500 5.500 12c-2.500 2.200-2.500 19 .3 21 3 2.200 11.200-2 16.200-10z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
    <path d="M26 23c5-9 13.500-13.500 16.500-11 2.500 2.200 2.500 19-.3 21-3 2.200-11.200-2-16.200-10z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
    <rect x="18.500" y="17" width="11" height="12" rx="4.500" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.400" />
    <path d="M9.500 15.500c2.500.6 5 2 7 4" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" fill="none" opacity="0.8" />
  </Svg>
);

export const LooksIcon = (p: P) => (
  <Svg {...p}>
    <path d="M24 12.500V11a3.600 3.600 0 1 1 3.600 3.600" fill="none" stroke={OUT} strokeWidth="2.800" strokeLinecap="round" />
    <path d="M24 13L8 24.500c-1.400 1-.8 3.500 1 3.500h30c1.800 0 2.400-2.500 1-3.500z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.300" strokeLinejoin="round" />
    <path d="M24 44S9.500 36 9.500 27c0-7 9.500-9.500 14.500-3 5-6.500 14.500-4 14.500 3 0 9-14.500 17-14.500 17z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
    <path d="M14 27c.2-2.200 1.600-3.600 3.600-3.900" stroke="#fff" strokeWidth="2.800" strokeLinecap="round" fill="none" opacity="0.85" />
  </Svg>
);

export const DiceIcon = (p: P) => (
  <Svg {...p}>
    <g transform="rotate(-9 24 24)">
      <path d="M24 5l17 8.500v20L24 43 7 33.500v-20z" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
      <path d="M24 5l17 8.500L24 22 7 13.500z" fill="#fff" stroke={OUT} strokeWidth="2.200" strokeLinejoin="round" />
      <path d="M24 22v21L7 33.500v-20z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.200" strokeLinejoin="round" />
      <ellipse cx="24" cy="13.500" rx="3.600" ry="2" fill={OUT} />
      <ellipse cx="12" cy="22" rx="1.900" ry="2.700" fill={OUT} />
      <ellipse cx="19" cy="34.500" rx="1.900" ry="2.700" fill={OUT} />
      <ellipse cx="29.500" cy="25.500" rx="1.900" ry="2.700" fill={OUT} />
      <ellipse cx="33" cy="28.500" rx="1.900" ry="2.700" fill={OUT} />
      <ellipse cx="36.500" cy="31" rx="1.900" ry="2.700" fill={OUT} />
    </g>
  </Svg>
);

export const FrameIcon = (p: P) => (
  <Svg {...p}>
    <path d="M14 11L24 3.500 34 11" fill="none" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
    <rect x="4.500" y="10.500" width="39" height="32" rx="4" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.400" />
    <rect x="10" y="16" width="28" height="21" rx="1.500" fill="url(#g-sky)" stroke={OUT} strokeWidth="2" />
    <circle cx="31" cy="21.500" r="3" fill="#fff4c4" />
    <path d="M11 36l8.500-10 6 6.500 4-4 7.500 7.500z" fill="url(#g-mint)" stroke={OUT} strokeWidth="1.800" strokeLinejoin="round" />
  </Svg>
);

export const NothingIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="24" cy="24" r="15" fill="none" stroke="#b7a4cf" strokeWidth="4.500" />
    <path d="M13.800 34.200L34.200 13.800" stroke="#b7a4cf" strokeWidth="4.500" strokeLinecap="round" />
  </Svg>
);
