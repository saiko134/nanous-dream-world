/**
 * Dudley's moon and everything that belongs to it: the moon that fills up, the
 * signs of the five ranks, the bar with its five stops, and a name in the
 * colours of a rank. All of it is drawn here, sharp at every size.
 */
import { useId, type CSSProperties, type ReactNode } from 'react';
import { MOON_STEPS, RANKS, rankColors } from '../config/moon';
import { pct } from '../core/moon';
import { Svg } from './icons';

const OUT = '#2c1a52';
type P = { size?: number; className?: string; style?: CSSProperties };

/** The colours of all ranks, once for the whole page (next to SvgDefs). */
export function MoonDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        {RANKS.map((_, i) => {
          const [light, main, deep, night] = rankColors(i);
          return (
            <g key={i}>
              <linearGradient id={`mr-lit-${i}`} x1="0" y1="0" x2="0.35" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="0.35" stopColor={light} />
                <stop offset="1" stopColor={main} />
              </linearGradient>
              <linearGradient id={`mr-main-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={light} />
                <stop offset="0.45" stopColor={main} />
                <stop offset="1" stopColor={deep} />
              </linearGradient>
              <radialGradient id={`mr-dark-${i}`} cx="0.62" cy="0.3" r="0.85">
                <stop offset="0" stopColor={deep} />
                <stop offset="1" stopColor={night} />
              </radialGradient>
            </g>
          );
        })}
        <linearGradient id="mn-lit" x1="0.75" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#fffef2" />
          <stop offset="0.42" stopColor="#ffe9a6" />
          <stop offset="1" stopColor="#f6b04a" />
        </linearGradient>
        <radialGradient id="mn-dark" cx="0.68" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#6a58b8" />
          <stop offset="0.55" stopColor="#3d2f82" />
          <stop offset="1" stopColor="#231a55" />
        </radialGradient>
        <radialGradient id="mn-shine" cx="0.66" cy="0.24" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mn-aurora" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9fff2" />
          <stop offset="0.4" stopColor="#7fd6ff" />
          <stop offset="0.75" stopColor="#8a8cff" />
          <stop offset="1" stopColor="#d58bff" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** the lit part of a disc, coming in from the right like a real moon that is growing */
function phase(f: number, cx: number, cy: number, r: number) {
  const rx = Math.max(0.01, r * Math.abs(1 - 2 * f));
  return `M${cx} ${cy - r}A${r} ${r} 0 0 1 ${cx} ${cy + r}A${rx.toFixed(2)} ${r} 0 0 ${f > 0.5 ? 1 : 0} ${cx} ${cy - r}Z`;
}
/** you can see the first bit of light at once, and the last bit of dark until the very end */
const seen = (full: number) => (full <= 0 ? 0 : full >= 10000 ? 1 : Math.max(0.045, Math.min(0.965, full / 10000)));
const fade = (x: number) => Math.max(0, Math.min(1, x));

const EAR_L = 'M22 47C16 33 15 19 18.500 9.500Q20.500 5.500 24.500 8C33 13.500 41 19 47 25Z';
const EAR_R = 'M98 47C104 33 105 19 101.500 9.500Q99.500 5.500 95.500 8C87 13.500 79 19 73 25Z';
const IN_L = 'M24.500 35C21.500 27 21 20 22.600 15C28 18.500 33 22 37 25.500Z';
const IN_R = 'M95.500 35C98.500 27 99 20 97.400 15C92 18.500 87 22 83 25.500Z';
const CRATERS: [number, number, number][] = [
  [86, 47, 6.5],
  [95, 66, 4.2],
  [79, 93, 7],
  [31, 53, 5.5],
  [25, 73, 3.8],
  [43, 97, 5],
  [62, 36, 3.6],
];

function Face({ color, wake, w = 3 }: { color: string; wake: boolean; w?: number }) {
  const line = { fill: 'none', stroke: color, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <g className="mn-face">
      {wake ? (
        <path {...line} d="M37 63Q43.500 55 50 63M70 63Q76.500 55 83 63" />
      ) : (
        <path {...line} d="M37 61Q43.500 68.500 50 61M70 61Q76.500 68.500 83 61" />
      )}
      <path d="M56.200 71.500Q60 69.500 63.800 71.500Q62.800 75.500 60 76.500Q57.200 75.500 56.200 71.500Z" fill={color} />
      <path {...line} strokeWidth={w * 0.85} d="M60 76.500V78.500Q59 83 53.500 82M60 78.500Q61 83 66.500 82" />
      <path {...line} strokeWidth={w * 0.6} opacity="0.75" d="M31 73.500L21.500 71.500M31.500 79L23 81M89 73.500L98.500 71.500M88.500 79L97 81" />
    </g>
  );
}

/**
 * The moon with Dudley's ears. Dark at the start; the light comes in from the
 * right, and at 100% it opens its eyes in a smile.
 */
export function DudleyMoon({ full, size = 64, className, style, glow, children }: P & { /** hundredths of a percent */ full: number; /** a soft light around it */ glow?: boolean; children?: ReactNode }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const f = seen(full);
  const done = full >= 10000;
  const rx = Math.max(0.01, 44 * Math.abs(1 - 2 * f)).toFixed(2);
  return (
    <span className={`dmoon ${glow ? 'has-glow' : ''} ${done ? 'is-full' : ''} ${className ?? ''}`} style={{ width: size, height: size, ['--f' as string]: f, ...style }} aria-hidden>
      <svg width={size} height={size} viewBox="0 0 120 120">
        <defs>
          <clipPath id={`mc-${id}`}>
            {done ? <rect x="-10" y="-10" width="140" height="140" /> : <path d={`M60 -10V20A${rx} 44 0 0 ${f > 0.5 ? 0 : 1} 60 108V130H130V-10Z`} />}
          </clipPath>
        </defs>
        {/* the night side */}
        <g stroke={OUT} strokeWidth="4" strokeLinejoin="round">
          <path d={EAR_L} fill="#33276f" />
          <path d={EAR_R} fill="#33276f" />
          <circle cx="60" cy="64" r="44" fill="url(#mn-dark)" />
        </g>
        <path d={IN_L} fill="#54459c" />
        <path d={IN_R} fill="#54459c" />
        <g fill="#1d1549" opacity="0.4">
          {CRATERS.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} />
          ))}
        </g>
        <Face color="#9d8ddc" wake={done} />
        {/* the light */}
        {f > 0 && (
          <>
            <g opacity={fade(f / 0.14)}>
              <path d={EAR_R} fill="url(#mn-lit)" stroke={OUT} strokeWidth="4" strokeLinejoin="round" />
              <path d={IN_R} fill="#ff9fb4" />
            </g>
            <g opacity={done ? 1 : fade((f - 0.82) / 0.14)}>
              <path d={EAR_L} fill="url(#mn-lit)" stroke={OUT} strokeWidth="4" strokeLinejoin="round" />
              <path d={IN_L} fill="#ff9fb4" />
            </g>
            <circle cx="60" cy="64" r="44" fill="none" stroke={OUT} strokeWidth="4" />
            <g clipPath={`url(#mc-${id})`}>
              <circle cx="60" cy="64" r="42.500" fill="url(#mn-lit)" />
              <g fill="#e09a3a" opacity="0.32">
                {CRATERS.map(([x, y, r], i) => (
                  <circle key={i} cx={x} cy={y} r={r} />
                ))}
              </g>
              <g fill="none" stroke="#fffbe2" strokeWidth="1.4" opacity="0.75">
                {CRATERS.map(([x, y, r], i) => (
                  <path key={i} d={`M${x - r * 0.8} ${y + r * 0.6}A${r} ${r} 0 0 0 ${x + r * 0.8} ${y + r * 0.6}`} />
                ))}
              </g>
              <ellipse cx="42" cy="72" rx="6.500" ry="4" fill="#ff8f9d" opacity="0.4" />
              <ellipse cx="78" cy="72" rx="6.500" ry="4" fill="#ff8f9d" opacity="0.4" />
              <circle cx="60" cy="64" r="42.500" fill="url(#mn-shine)" />
              <Face color="#7a3f16" wake={done} w={3.4} />
            </g>
          </>
        )}
        {children}
      </svg>
    </span>
  );
}

/** the same moon as a little picture in a line of text */
export function MoonMini({ full, size = 20, className, style }: P & { full: number }) {
  const f = seen(full);
  return (
    <Svg size={size} className={className} style={style}>
      <path d="M8.500 21C5.500 14 5.800 8 7.600 4.200Q9 2.600 11 4C15 6.400 18 8.600 20 11Z" fill={f >= 0.96 ? '#ffd873' : '#4a3b92'} stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M39.500 21C42.500 14 42.200 8 40.400 4.200Q39 2.600 37 4C33 6.400 30 8.600 28 11Z" fill={f > 0 ? '#ffd873' : '#4a3b92'} stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="24" cy="26.500" r="18" fill="url(#mn-dark)" stroke={OUT} strokeWidth="2.6" />
      {f > 0 && <path d={f >= 1 ? 'M24 9.800a16.700 16.700 0 1 0 .01 0z' : phase(f, 24, 26.5, 16.7)} fill="url(#mn-lit)" />}
      <path d="M14.500 25.500q2.700 3.600 5.400 0M28.100 25.500q2.700 3.600 5.400 0M21.500 31.500q2.500 2.200 5 0" fill="none" stroke={f > 0.45 ? '#7a3f16' : '#b9abf0'} strokeWidth="2.200" strokeLinecap="round" />
    </Svg>
  );
}

/* ---------------- the signs of the ranks ---------------- */

const star = (cx: number, cy: number, r: number, k = 0.44, n = 5, turn = -90) =>
  `M${Array.from({ length: n * 2 }, (_, i) => {
    const a = ((turn + (i * 180) / n) * Math.PI) / 180;
    const q = i % 2 ? r * k : r;
    return `${(cx + Math.cos(a) * q).toFixed(2)} ${(cy + Math.sin(a) * q).toFixed(2)}`;
  }).join('L')}Z`;
/** a feather that hangs from its top */
const feather = (x: number, y: number, h: number, w: number) => `M${x} ${y}C${x - w} ${y + h * 0.3} ${x - w * 0.9} ${y + h * 0.75} ${x} ${y + h}C${x + w * 0.9} ${y + h * 0.75} ${x + w} ${y + h * 0.3} ${x} ${y}Z`;

const SIGNS: (() => ReactNode)[] = [
  // nobody yet: a moon that sleeps
  () => (
    <>
      <circle cx="32" cy="33" r="19" fill="url(#mr-dark-0)" stroke={OUT} strokeWidth="3" />
      <path d={phase(0.12, 32, 33, 17.4)} fill="url(#mr-lit-0)" />
      <path d="M22 33q3 3.600 6 0M35 33q3 3.600 6 0" fill="none" stroke="#c9bff2" strokeWidth="2.400" strokeLinecap="round" />
    </>
  ),
  // Dream Walker: a crescent with a lantern on its tip
  () => (
    <>
      <circle cx="29" cy="33" r="22" fill="url(#mr-dark-1)" stroke={OUT} strokeWidth="3" />
      <path d="M31 12.500A20.500 20.500 0 1 0 49.500 34A16.500 16.500 0 1 1 31 12.500Z" fill="url(#mr-lit-1)" stroke={OUT} strokeWidth="2.200" strokeLinejoin="round" />
      <circle cx="16.500" cy="37" r="2.200" fill="#d98a48" opacity="0.6" />
      <circle cx="24.500" cy="47" r="2.900" fill="#d98a48" opacity="0.6" />
      <path d="M33 13.500Q44 9 46.500 20" fill="none" stroke={OUT} strokeWidth="5" strokeLinecap="round" />
      <path d="M33 13.500Q44 9 46.500 20" fill="none" stroke="#f7c07c" strokeWidth="2.200" strokeLinecap="round" />
      <circle className="em-glow" cx="46.500" cy="31" r="13" fill="#ffd98a" opacity="0.35" />
      <path d="M40.500 24.500L43.500 20H49.500L52.500 24.500Z" fill="url(#mr-main-1)" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
      <path d="M41 24.500H52L53.500 37.500H39.500Z" fill="#fff3c0" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
      <path d="M46.500 27C49.500 30 50 32 49 34.200A2.900 2.900 0 0 1 44 34.200C43 32 43.800 30 46.500 27Z" fill="#ff8a3c" />
      <rect x="38.500" y="37.500" width="16" height="4.200" rx="2" fill="url(#mr-main-1)" stroke={OUT} strokeWidth="2.400" />
      <path d={star(24, 27, 4.4)} fill="#ffe9c2" />
    </>
  ),
  // Dream Catcher: half a moon in a hoop, with feathers
  () => (
    <>
      {[
        [18, 43, 15, 4.6],
        [32, 47, 16, 5],
        [46, 43, 15, 4.6],
      ].map(([x, y, h, w], i) => (
        <g key={i}>
          <path d={feather(x, y, h, w)} fill={i === 1 ? '#fff6dc' : 'url(#mr-main-2)'} stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
          <path d={`M${x} ${y + 3}V${y + h - 3}`} stroke={i === 1 ? '#e0b45c' : '#e2fff4'} strokeWidth="1.300" strokeLinecap="round" />
          <circle cx={x} cy={y} r="2.700" fill="#ffd46e" stroke={OUT} strokeWidth="1.800" />
        </g>
      ))}
      <circle cx="32" cy="27" r="21" fill="url(#mr-dark-2)" stroke={OUT} strokeWidth="6.500" />
      <circle cx="32" cy="27" r="21" fill="none" stroke="url(#mr-main-2)" strokeWidth="3.600" />
      <path d="M32 8L46 41M32 8L18 41M12.500 20L51.500 20M12.500 20L45 42M51.500 20L19 42" fill="none" stroke="#a6f5de" strokeWidth="1.200" opacity="0.8" />
      <circle cx="32" cy="27.500" r="11.500" fill="url(#mr-dark-2)" stroke={OUT} strokeWidth="2.400" />
      <path d={phase(0.5, 32, 27.5, 10.6)} fill="url(#mr-lit-2)" />
      <circle cx="37" cy="24" r="1.700" fill="#0f7a6c" opacity="0.35" />
      <circle cx="35.500" cy="32" r="2.200" fill="#0f7a6c" opacity="0.35" />
      <path d={star(26.5, 27.5, 3.4)} fill="#fff6dc" />
    </>
  ),
  // Dream Weaver: a moon with wings of light
  () => (
    <>
      {[-1, 1].map((s) => (
        <g key={s} transform={s < 0 ? undefined : 'matrix(-1 0 0 1 64 0)'} stroke={OUT} strokeWidth="2.400" strokeLinejoin="round">
          <path d="M25 40C13 47 7 48 3 46.500C6 44 7 41.500 7 39.500C4 39.500 2 38 1.500 35.500C5 35.500 6.500 33.500 6.300 31.500C2.500 30 .8 26 1.500 21C9 26 17 26 25 25Z" fill="url(#mn-aurora)" />
          <path d="M21 31C15 32 11 31.500 7.500 30M21 37C16 39.500 12 40 8.500 39" fill="none" stroke="#fff" strokeWidth="1.600" strokeLinecap="round" opacity="0.85" />
        </g>
      ))}
      <circle cx="32" cy="31" r="17.500" fill="url(#mr-dark-3)" stroke={OUT} strokeWidth="3" />
      <path d={phase(0.68, 32, 31, 16)} fill="url(#mr-lit-3)" />
      <circle cx="39" cy="24.500" r="2.400" fill="#2b4fc4" opacity="0.28" />
      <circle cx="37" cy="38" r="3.200" fill="#2b4fc4" opacity="0.28" />
      <path d={star(31.5, 31, 8.4, 0.4, 4)} fill="#ffffff" stroke="#2b4fc4" strokeWidth="1.600" strokeLinejoin="round" />
      <path d="M22 52.500Q32 58.500 42 52.500" fill="none" stroke={OUT} strokeWidth="6" strokeLinecap="round" />
      <path d="M22 52.500Q32 58.500 42 52.500" fill="none" stroke="url(#mn-aurora)" strokeWidth="3" strokeLinecap="round" />
      <path d={star(32, 8.5, 5.4)} fill="#e4f0ff" stroke={OUT} strokeWidth="2" strokeLinejoin="round" />
    </>
  ),
  // Dream Keeper: the moon is a lock, with two keys and a crown of stars
  () => (
    <>
      {[-1, 1].map((s) => (
        <g key={s} transform={s < 0 ? undefined : 'matrix(-1 0 0 1 64 0)'}>
          <path d="M15 57L46 26" stroke={OUT} strokeWidth="7" strokeLinecap="round" />
          <path d="M15 57L46 26" stroke="#ffd46e" strokeWidth="3.400" strokeLinecap="round" />
          <path d="M18 54L24 60M23 49L29.500 55.500" stroke={OUT} strokeWidth="6.400" strokeLinecap="round" />
          <path d="M18 54L24 60M23 49L29.500 55.500" stroke="#ffd46e" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
      <path d="M13 21L11 6.500L21 13L32 3.500L43 13L53 6.500L51 21Z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.600" strokeLinejoin="round" />
      <circle cx="11" cy="6.500" r="2.800" fill="#e6c4ff" stroke={OUT} strokeWidth="1.800" />
      <circle cx="53" cy="6.500" r="2.800" fill="#e6c4ff" stroke={OUT} strokeWidth="1.800" />
      <circle cx="32" cy="4" r="3.200" fill="#ffffff" stroke={OUT} strokeWidth="1.800" />
      <circle cx="32" cy="32" r="19" fill="url(#mr-dark-4)" stroke={OUT} strokeWidth="3" />
      <path d={phase(0.86, 32, 32, 17.4)} fill="url(#mr-lit-4)" />
      <circle cx="42" cy="25" r="2.400" fill="#5a26b8" opacity="0.26" />
      <circle cx="43" cy="38" r="3" fill="#5a26b8" opacity="0.26" />
      <circle cx="22" cy="40" r="2.400" fill="#5a26b8" opacity="0.26" />
      <path d="M32 22.500A6 6 0 0 0 28.800 33.600L26.600 43H37.400L35.200 33.600A6 6 0 0 0 32 22.500Z" fill="#2a1060" stroke="#7a3fe0" strokeWidth="1.600" strokeLinejoin="round" />
      <path d={star(32, 28.3, 3)} fill="#ffd46e" />
    </>
  ),
  // Dream Legend: the full moon with his ears, a crown and a wreath of rays
  () => (
    <>
      <g className="em-rays">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M26.500 15L32 .8L37.500 15Z" transform={`rotate(${i * 30} 32 34)`} fill={i % 2 ? '#ffb938' : '#ffe27a'} stroke={OUT} strokeWidth="1.800" strokeLinejoin="round" />
        ))}
      </g>
      <path d="M13.500 27C10.500 20 11 14 13 11Q14.500 10 16.500 11.500L26 18.500Z" fill="url(#mr-lit-5)" stroke={OUT} strokeWidth="2.600" strokeLinejoin="round" />
      <path d="M50.500 27C53.500 20 53 14 51 11Q49.500 10 47.500 11.500L38 18.500Z" fill="url(#mr-lit-5)" stroke={OUT} strokeWidth="2.600" strokeLinejoin="round" />
      <circle cx="32" cy="35" r="19.500" fill="url(#mr-lit-5)" stroke={OUT} strokeWidth="3" />
      <circle cx="44" cy="44" r="3" fill="#d98a1c" opacity="0.32" />
      <circle cx="20.500" cy="44" r="2.200" fill="#d98a1c" opacity="0.32" />
      <path d="M21 36q3.300-4.600 6.600 0M36.400 36q3.300-4.600 6.600 0" fill="none" stroke="#6b3208" strokeWidth="2.600" strokeLinecap="round" />
      <path d="M30 40.500Q32 39.500 34 40.500Q33.500 42.500 32 43Q30.500 42.500 30 40.500Z" fill="#6b3208" />
      <path d="M32 43Q31 46.500 27.500 45.500M32 43Q33 46.500 36.500 45.500" fill="none" stroke="#6b3208" strokeWidth="1.900" strokeLinecap="round" />
      <path d="M20.500 25L19 13.500L26 18.200L32 10.500L38 18.200L45 13.500L43.500 25Q32 20.500 20.500 25Z" fill="url(#mr-main-4)" stroke={OUT} strokeWidth="2.400" strokeLinejoin="round" />
      <path d={star(32, 18.6, 3.6)} fill="#fff" />
      <circle cx="24.500" cy="21" r="1.500" fill="#ffe27a" />
      <circle cx="39.500" cy="21" r="1.500" fill="#ffe27a" />
    </>
  ),
];

/** The sign of a rank (0 to 5). `off`: not reached yet, only its shadow. */
export function RankEmblem({ rank, size = 24, off, className, style }: P & { rank: number; off?: boolean }) {
  const r = Math.max(0, Math.min(5, rank));
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={`emblem em-${r} ${off ? 'is-off' : ''} ${className ?? ''}`} style={style} aria-hidden>
      {SIGNS[r]()}
    </svg>
  );
}

/** A name in the colours of a rank. A Dream Legend has a name of gold that catches the light. */
export function RankName({ rank, children, sign = 18 }: { rank: number; children: ReactNode; /** how big the sign in front of it is (0: none) */ sign?: number }) {
  return (
    <span className={`rk rk-${rank}`} title={RANKS[rank]}>
      {sign > 0 && rank > 0 && <RankEmblem rank={rank} size={sign} />}
      <span className="rk-text">{children}</span>
    </span>
  );
}

/** the bar from 0 to 100% with the five stops on it */
export function MoonBar({ full, rank, big, mark }: { full: number; rank: number; /** with the signs of the ranks on it */ big?: boolean; /** where somebody else is */ mark?: number }) {
  return (
    <span className={`mbar ${big ? 'is-big' : ''}`} style={{ ['--p' as string]: `${full / 100}%` }} role="progressbar" aria-valuenow={Math.floor(full / 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Completion">
      <span className="mbar-tube">
        <i className="mbar-fill" />
      </span>
      {mark !== undefined && <em className="mbar-mark" style={{ left: `${mark / 100}%` }} aria-hidden />}
      {MOON_STEPS.map((s, i) => (
        <span key={s.at} className={`mbar-stop ${rank > i ? 'on' : ''} ${rank === i ? 'is-next' : ''}`} style={{ left: `${s.at}%`, ['--c' as string]: s.colors[1], ['--d' as string]: s.colors[2] }} aria-hidden>
          {big && <RankEmblem rank={i + 1} size={26} off={rank <= i} />}
        </span>
      ))}
    </span>
  );
}

/** "42.73%" with the part behind the dot smaller */
export function MoonPct({ full, digits = 1 }: { full: number; digits?: 0 | 1 | 2 }) {
  const [a, b] = pct(full, digits).replace('%', '').split('.');
  return (
    <span className="mpct">
      {a}
      {b !== undefined && <small>.{b}</small>}
      <i>%</i>
    </span>
  );
}

/** on a podium block */
export const MoonValue = ({ full }: { full: number }) => (
  <>
    <MoonMini full={full} size={18} /> <MoonPct full={full} />
  </>
);
