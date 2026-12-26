/**
 * The four signs of the navigation bar since the season with the moon: soft
 * shapes without hard black lines, lit from above, with a little magic in each.
 * (The gradients are in TabDefs, which SvgDefs puts in the page once.)
 */
import type { CSSProperties, ReactNode } from 'react';

interface P {
  size?: number;
  className?: string;
  style?: CSSProperties;
}

export function TabDefs() {
  const lg = (id: string, ...c: string[]) => (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      {c.map((k, i) => (
        <stop key={i} offset={i / (c.length - 1)} stopColor={k} />
      ))}
    </linearGradient>
  );
  return (
    <>
      {lg('t-gold', '#fff2bd', '#fbcf6b', '#e79a3a', '#c2742a')}
      {lg('t-star', '#fffbe0', '#ffd95f', '#ffae35')}
      {lg('t-cloud', '#ffffff', '#efe2ff', '#c3a4f2')}
      {lg('t-cream', '#fffaf6', '#f6e3f7', '#d9bdec')}
      {lg('t-roof', '#d3acff', '#9d66ee', '#7440d2')}
      {lg('t-warm', '#fff6c9', '#ffd573', '#ff9f52')}
      {lg('t-purple', '#a878f5', '#7d48dc', '#5a2cb4')}
      {lg('t-lilac', '#ecd9ff', '#c49bfb', '#9763ea')}
      {lg('t-bag', '#ffc4ef', '#e47fe0', '#a94fd0', '#7f36b8')}
      <radialGradient id="t-portal" cx="0.5" cy="0.52" r="0.62">
        <stop offset="0" stopColor="#fff0ff" />
        <stop offset="0.24" stopColor="#f3a6ff" />
        <stop offset="0.58" stopColor="#9a4bf0" />
        <stop offset="1" stopColor="#3b1a9c" />
      </radialGradient>
    </>
  );
}

const Icon = ({ size = 28, className, style, children }: P & { children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" className={className} style={style} strokeLinejoin="round" strokeLinecap="round" aria-hidden>
    {children}
  </svg>
);
/** a star with round points */
const STAR = 'M0-8.200l2.500 5.200 5.700.8-4.100 4 1 5.700L0 4.800l-5.100 2.700 1-5.700-4.100-4 5.700-.8z';
const Star = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={STAR} fill="#b46a1e" stroke="#b46a1e" strokeWidth="4.600" />
    <path d={STAR} fill="url(#t-star)" stroke="url(#t-star)" strokeWidth="2.200" />
    <path d="M-4.800-1.300l3-.500 1.400-2.900" stroke="#fff" strokeWidth="1.500" fill="none" opacity="0.9" />
  </g>
);

export function SoftPlay(p: P) {
  return (
    <Icon {...p}>
      <ellipse cx="32" cy="60" rx="25" ry="3" fill="#160838" opacity="0.32" />
      <path d="M8.500 56V32a23.500 23.500 0 0 1 47 0v24z" fill="url(#t-gold)" stroke="#a7642a" strokeWidth="1.500" />
      <path d="M11.500 54V32a20.500 20.500 0 0 1 41 0" fill="none" stroke="#fffbe2" strokeWidth="1.700" opacity="0.85" />
      <path d="M10 43h6.500M10.800 27.500l6.800 2.200M47.500 43H54M53.200 27.500l-6.800 2.200M19.500 13.800l3.900 5.800M44.500 13.800l-3.900 5.800" stroke="#a7642a" strokeWidth="1.400" opacity="0.42" />
      <path d="M17 57V33a15 15 0 0 1 30 0v24z" fill="url(#t-portal)" stroke="#9a5a26" strokeWidth="1.500" />
      <g fill="none">
        <path d="M31.500 36.300c2.700-1 5 1.200 4.200 3.800-1 3.200-5.300 4-8 1.600-3.500-3.100-2.600-8.700 1.300-11.200 5-3.100 11.500-.5 13.200 5" stroke="#fff" strokeWidth="2.300" opacity="0.92" />
        <path d="M21.500 40.500c.4 4.900 4.200 8.900 9.300 9.300 4.900.4 9.300-2.300 11.100-6.500" stroke="#ffd2f8" strokeWidth="2.100" opacity="0.8" />
        <path d="M22.300 32.500c1-4.200 4.300-7.200 8.300-8.100" stroke="#ffd2f8" strokeWidth="1.700" opacity="0.6" />
      </g>
      <circle cx="25" cy="47.500" r="1.100" fill="#fff" />
      <circle cx="41.500" cy="28.500" r="1.200" fill="#fff" />
      <circle cx="23.300" cy="37" r="0.900" fill="#fff" />
      <g fill="url(#t-cloud)">
        <circle cx="11.500" cy="53" r="6.800" />
        <circle cx="20" cy="55.500" r="5.200" />
        <circle cx="52.500" cy="53" r="6.800" />
        <circle cx="44" cy="55.500" r="5.200" />
        <circle cx="32" cy="58.500" r="4.200" />
        <circle cx="26" cy="58" r="3.800" />
        <circle cx="38" cy="58" r="3.800" />
        <circle cx="5.800" cy="57" r="4.200" />
        <circle cx="58.200" cy="57" r="4.200" />
      </g>
      <path d="M7.500 50.500a5 5 0 0 1 4.500-3M49 49.500a5 5 0 0 1 4.500-2" stroke="#fff" strokeWidth="1.600" fill="none" />
      <Star x={32} y={9.800} s={1.060} />
    </Icon>
  );
}

export function SoftHome(p: P) {
  return (
    <Icon {...p}>
      <ellipse cx="32" cy="60" rx="24" ry="3" fill="#160838" opacity="0.32" />
      <rect x="42.500" y="11" width="8.500" height="17" rx="2.600" fill="#c79af6" stroke="#8250d0" strokeWidth="1.300" />
      <rect x="41.200" y="9.500" width="11.100" height="4.600" rx="2.300" fill="#ead3ff" stroke="#8250d0" strokeWidth="1.200" />
      <path d="M12.500 31v21.500a6 6 0 0 0 6 6h27a6 6 0 0 0 6-6V31L32 14z" fill="url(#t-cream)" stroke="#9a78cf" strokeWidth="1.400" />
      <path d="M44 24.500l7.500 6.500v21.500a6 6 0 0 1-6 6H42z" fill="#8a5bd0" opacity="0.14" />
      <path d="M7.300 33.300l21.500-20a4.700 4.700 0 0 1 6.400 0l21.500 20" fill="none" stroke="#5b2cae" strokeWidth="10.800" />
      <path d="M7.300 33.300l21.500-20a4.700 4.700 0 0 1 6.400 0l21.500 20" fill="none" stroke="url(#t-roof)" strokeWidth="8.200" />
      <path d="M8.300 30l20-18.500" stroke="#fff" strokeWidth="1.900" opacity="0.65" />
      <path d="M21.800 58V44.500a10.200 10.200 0 0 1 20.400 0V58z" fill="url(#t-warm)" stroke="#a26fd2" strokeWidth="1.500" />
      <path d="M26 58v-8.800l.7-6.800 3.700 3a8 8 0 0 1 3.200 0l3.700-3 .7 6.800V58z" fill="#2c1a52" stroke="#2c1a52" strokeWidth="1" />
      <ellipse cx="29.300" cy="49.500" rx="1.500" ry="1.900" fill="#ffd85e" />
      <ellipse cx="34.700" cy="49.500" rx="1.500" ry="1.900" fill="#ffd85e" />
      <g>
        <circle cx="13" cy="56" r="4.200" fill="#8f5fe0" />
        <circle cx="17.500" cy="57" r="3.200" fill="#a97bf0" />
        <circle cx="51" cy="56" r="4.200" fill="#8f5fe0" />
        <circle cx="46.500" cy="57" r="3.200" fill="#a97bf0" />
        <circle cx="12" cy="54.500" r="1.300" fill="#ffb4dc" />
        <circle cx="16.500" cy="56.500" r="1.100" fill="#ffe08a" />
        <circle cx="52" cy="54.500" r="1.300" fill="#ffb4dc" />
        <circle cx="47.500" cy="56.500" r="1.100" fill="#ffe08a" />
      </g>
    </Icon>
  );
}

export function SoftLocker(p: P) {
  const door = (x: number) => (
    <>
      <rect x={x} y="20" width="16" height="31.500" rx="4.600" fill="url(#t-lilac)" stroke="#6a3cc6" strokeWidth="1.300" />
      <path d={`M${x + 2.600} 46V25.500a3 3 0 0 1 3-3h5`} stroke="#fff" strokeWidth="1.700" fill="none" opacity="0.7" />
    </>
  );
  return (
    <Icon {...p}>
      <ellipse cx="32" cy="60" rx="23" ry="3" fill="#160838" opacity="0.32" />
      <rect x="14" y="52" width="8.500" height="7.500" rx="2.600" fill="#5a2cb4" />
      <rect x="41.500" y="52" width="8.500" height="7.500" rx="2.600" fill="#5a2cb4" />
      <path d="M10.500 21v-4.800c0-3.300 2.300-5.200 5.200-5.200h5.800C23.700 6.700 27.500 4.500 32 4.500S40.300 6.700 42.500 11h5.800c2.900 0 5.200 1.900 5.200 5.200V50a6 6 0 0 1-6 6h-31a6 6 0 0 1-6-6z" fill="url(#t-purple)" stroke="#5526a8" strokeWidth="1.500" />
      <path d="M14.300 15.600c.3-1 1.200-1.700 2.400-1.700h6.400c1.900-4 4.800-6.300 8.900-6.300" stroke="#fff" strokeWidth="1.700" fill="none" opacity="0.6" />
      {door(14.800)}
      {door(33.200)}
      <path d="M24.500 28.200a4.300 4.300 0 1 0 1 6.800 5 5 0 0 1-1-6.800z" fill="#fff3c4" opacity="0.95" />
      <path d="M41.200 27.500l1.200 2.600 2.800.4-2 2 .5 2.800-2.500-1.300-2.500 1.300.5-2.800-2-2 2.800-.4z" fill="#fff3c4" stroke="#fff3c4" strokeWidth="1" opacity="0.95" />
      <circle cx="27.800" cy="41" r="2.500" fill="url(#t-star)" stroke="#b46a1e" strokeWidth="1.100" />
      <circle cx="36.200" cy="41" r="2.500" fill="url(#t-star)" stroke="#b46a1e" strokeWidth="1.100" />
      <Star x={32} y={12.600} s={0.480} />
    </Icon>
  );
}

export function SoftShop(p: P) {
  return (
    <Icon {...p}>
      <ellipse cx="32" cy="60" rx="24" ry="3" fill="#160838" opacity="0.32" />
      <path d="M21.500 27v-8.500a10.500 10.500 0 0 1 21 0V27" fill="none" stroke="#a7642a" strokeWidth="5.400" />
      <path d="M21.500 27v-8.500a10.500 10.500 0 0 1 21 0V27" fill="none" stroke="url(#t-star)" strokeWidth="3.400" />
      <path d="M13.500 22h37a4.500 4.500 0 0 1 4.500 4.200l2 25.800a6.200 6.200 0 0 1-6.200 6.700H13.200A6.200 6.200 0 0 1 7 52l2-25.800A4.500 4.500 0 0 1 13.500 22z" fill="url(#t-bag)" stroke="#75309f" strokeWidth="1.500" />
      <path d="M46 22.800h4.500a4 4 0 0 1 3.900 3.600l2 25.800a5.500 5.500 0 0 1-5.500 5.800H48z" fill="#5a1f8c" opacity="0.16" />
      <path d="M12.200 28.500c0-2 1-3.200 2.800-3.200h32" stroke="#fff" strokeWidth="2" fill="none" opacity="0.75" />
      <path d="M11.500 35.500l-1.300 15" stroke="#fff" strokeWidth="2.300" opacity="0.5" />
      <circle cx="21.500" cy="27.500" r="1.900" fill="#75309f" />
      <circle cx="42.500" cy="27.500" r="1.900" fill="#75309f" />
      <Star x={32} y={42} s={1.180} />
      <circle cx="46.500" cy="34.500" r="1.200" fill="#fff" opacity="0.9" />
      <circle cx="17.800" cy="50" r="1.100" fill="#fff" opacity="0.8" />
    </Icon>
  );
}
