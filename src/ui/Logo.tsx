/** Brand marks: the Nanou's Dream world logo, the two game logos and the dreamy sky. */
import { memo, useMemo, type CSSProperties } from 'react';
import { mulberry32 } from '../core/util';
import type { GameId } from '../config/games';

/** [x, y, radius] of the sparkles around the logo */
const SPARKS = [
  [56, 40, 10],
  [312, 118, 8],
  [48, 150, 7],
  [262, 160, 6],
  [120, 20, 6],
];

export function MainLogo({ width = 300, style, className }: { width?: number; style?: CSSProperties; className?: string }) {
  const k = width / 360;
  return (
    <span className={`main-logo ${className ?? ''}`} style={{ width, height: 190 * k, ...style }}>
      <LogoArt width={width} />
      {/* little pictures of their own: inside the logo every twinkle would make the phone paint all letters and shadows again */}
      {SPARKS.map(([x, y, r], i) => (
        <svg key={i} viewBox="-10 -10 20 20" className="logo-twinkle" aria-hidden style={{ left: (x - r) * k, top: (y - r) * k, width: 2 * r * k, height: 2 * r * k, animationDelay: `${i * 0.37}s` }}>
          <path d="M0-10C1.5-3 3-1.5 10 0 3 1.5 1.5 3 0 10-1.5 3-3 1.5-10 0-3-1.5-1.5-3 0-10z" fill="#fff8d6" />
        </svg>
      ))}
    </span>
  );
}

const LogoArt = memo(function LogoArt({ width }: { width: number }) {
  return (
    <svg viewBox="0 0 360 190" width={width} height={(width * 190) / 360} aria-label="Nanou's Dream world">
      <defs>
        <linearGradient id="lg-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset="0.4" stopColor="#ffe39a" />
          <stop offset="0.7" stopColor="#f0b94e" />
          <stop offset="1" stopColor="#c98a2d" />
        </linearGradient>
        <linearGradient id="lg-dream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#ffd3e6" />
          <stop offset="0.75" stopColor="#f58cb4" />
          <stop offset="1" stopColor="#c9578a" />
        </linearGradient>
        <linearGradient id="lg-world" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.4" stopColor="#e3d8ff" />
          <stop offset="1" stopColor="#9c84ee" />
        </linearGradient>
        <filter id="lg-shadow" x="-10%" y="-10%" width="120%" height="140%">
          <feDropShadow dx="0" dy="5" stdDeviation="3" floodColor="#2a1650" floodOpacity="0.45" />
        </filter>
      </defs>
      {/* crescent moon behind */}
      <path d="M300 22a34 34 0 1 0 30 48 28 28 0 1 1-30-48z" fill="url(#lg-gold)" stroke="#7a4a12" strokeWidth="3" filter="url(#lg-shadow)" />
      <g filter="url(#lg-shadow)">
        <text
          x="174"
          y="78"
          textAnchor="middle"
          fontFamily="'Grand Hotel', cursive"
          fontSize="76"
          fill="url(#lg-gold)"
          stroke="#6e1f3c"
          strokeWidth="9"
          paintOrder="stroke"
          strokeLinejoin="round"
        >
          Nanou&apos;s
        </text>
        <text
          x="180"
          y="136"
          textAnchor="middle"
          fontFamily="'Baloo 2', sans-serif"
          fontWeight="800"
          fontSize="60"
          letterSpacing="1"
          fill="url(#lg-dream)"
          stroke="#4a1f5c"
          strokeWidth="10"
          paintOrder="stroke"
          strokeLinejoin="round"
        >
          DREAM
        </text>
        <text
          x="180"
          y="176"
          textAnchor="middle"
          fontFamily="'Baloo 2', sans-serif"
          fontWeight="800"
          fontSize="40"
          letterSpacing="5"
          fill="url(#lg-world)"
          stroke="#33276a"
          strokeWidth="8"
          paintOrder="stroke"
          strokeLinejoin="round"
        >
          WORLD
        </text>
      </g>
    </svg>
  );
});

export function DudleyGolfLogo({ width = 150 }: { width?: number }) {
  return (
    <svg viewBox="0 0 220 96" width={width} height={(width * 96) / 220} aria-label="Dudley Golf">
      <defs>
        <linearGradient id="pgl-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.1" stopColor="#fbffe0" />
          <stop offset="0.5" stopColor="#c4f27a" />
          <stop offset="0.9" stopColor="#3fb56a" />
        </linearGradient>
        <radialGradient id="pgl-w" cx="0.34" cy="0.28" r="0.8">
          <stop offset="0" stopColor="#ffc0da" />
          <stop offset="0.55" stopColor="#ff6aa5" />
          <stop offset="1" stopColor="#d92a74" />
        </radialGradient>
        <linearGradient id="pgl-f" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ff5f7d" />
          <stop offset="1" stopColor="#ffb03d" />
        </linearGradient>
      </defs>
      {/* the thread the ball has rolled off */}
      <path d="M6 84c20 9 40 6 62-3" fill="none" stroke="#123f4e" strokeWidth="9" strokeLinecap="round" />
      <path d="M6 84c20 9 40 6 62-3" fill="none" stroke="#ff7db0" strokeWidth="4" strokeLinecap="round" />
      <text x="84" y="40" textAnchor="middle" fontFamily="'Grand Hotel', cursive" fontSize="45" fill="#fff" stroke="#1d5f74" strokeWidth="7" paintOrder="stroke" strokeLinejoin="round">
        Dudley
      </text>
      <g textAnchor="middle" fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="54" fill="url(#pgl-g)" stroke="#123f4e" strokeWidth="9" paintOrder="stroke" strokeLinejoin="round">
        <text x="46" y="85">G</text>
        <text x="134" y="85">L</text>
        <text x="165" y="85">F</text>
      </g>
      {/* a ball of wool for an O */}
      <g strokeLinecap="round">
        <circle cx="91" cy="68" r="19.5" fill="url(#pgl-w)" stroke="#123f4e" strokeWidth="4.500" />
        <path d="M77 59c9-8 21-8 28 0M74 68c10-9 25-9 34 0M77 78c8-9 21-9 28-1" fill="none" stroke="#fff" strokeWidth="2.200" opacity="0.75" />
        <path d="M84 52c-6 10-6 22 0 32M98 52c6 9 6 22 1 31" fill="none" stroke="#a5104f" strokeWidth="2" opacity="0.5" />
      </g>
      {/* the flag */}
      <path d="M190 84V16" stroke="#123f4e" strokeWidth="8" strokeLinecap="round" />
      <path d="M191 15c10 4 17 7 25 15-9 5-16 7-25 9z" fill="url(#pgl-f)" stroke="#123f4e" strokeWidth="4" strokeLinejoin="round" />
      <path d="M190 84V16" stroke="#fff6dc" strokeWidth="3.400" strokeLinecap="round" />
      <circle cx="190" cy="13" r="4" fill="#ffd75a" stroke="#123f4e" strokeWidth="2.600" />
    </svg>
  );
}

export function DudleyJumpLogo({ width = 150 }: { width?: number }) {
  return (
    <svg viewBox="0 0 220 96" width={width} height={(width * 96) / 220} aria-label="Dudley Jump">
      <defs>
        <linearGradient id="djl-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.42" stopColor="#c8f2ff" />
          <stop offset="1" stopColor="#4a9df2" />
        </linearGradient>
      </defs>
      <text x="82" y="42" textAnchor="middle" fontFamily="'Grand Hotel', cursive" fontSize="45" fill="#fff" stroke="#3d2f9c" strokeWidth="7" paintOrder="stroke" strokeLinejoin="round">
        Dudley
      </text>
      {/* the letters hop: every one a little higher */}
      <g fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="49" textAnchor="middle" fill="url(#djl-g)" stroke="#232a7c" strokeWidth="8" paintOrder="stroke" strokeLinejoin="round">
        <text transform="translate(45 92) rotate(-7)">J</text>
        <text transform="translate(79 89) rotate(-3)">U</text>
        <text transform="translate(119 85)">M</text>
        <text transform="translate(157 80) rotate(5)">P</text>
      </g>
      {/* a cloud with a springy cat on it */}
      <path d="M172 53c-7 0-9-9-2-11 1-7 11-8 14-3 5-4 13-1 13 5 8 0 8 9 1 9z" fill="#fff" stroke="#232a7c" strokeWidth="3" strokeLinejoin="round" />
      <path d="M176 24c-1-6 0-14 2-14l5 4h8l5-4c2 0 3 8 2 14-2 8-20 8-22 0z" fill="#2f2740" stroke="#1a1430" strokeWidth="2" strokeLinejoin="round" />
      <path d="M182 21.500q2-3 4 0M189 21.500q2-3 4 0" fill="none" stroke="#ffe27a" strokeWidth="2.200" strokeLinecap="round" />
      <path d="M180 36l3-3-3-3M194 36l-3-3 3-3" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const BLOCK_LETTERS: [string, string, string, string][] = [
  ['B', '#ff93a4', '#f8385c', '#a80f38'],
  ['L', '#ffc27a', '#ff8a1e', '#b85200'],
  ['O', '#fff2a1', '#ffc917', '#b98100'],
  ['C', '#93f0bf', '#22c474', '#0b7a4c'],
  ['K', '#a3d8ff', '#2f9dff', '#0e5cb8'],
  ['S', '#c9adff', '#8a4dff', '#4f1fb8'],
];

export function DreamBlocksLogo({ width = 150 }: { width?: number }) {
  return (
    <svg viewBox="0 0 220 96" width={width} height={(width * 96) / 220} aria-label="Dream Blocks">
      <defs>
        {BLOCK_LETTERS.map(([l, a, b]) => (
          <linearGradient key={l} id={`dbl-${l}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={a} />
            <stop offset="0.45" stopColor={b} />
          </linearGradient>
        ))}
      </defs>
      {BLOCK_LETTERS.map(([l, , , dark], i) => (
        <g key={l} transform={`translate(${23 + i * 35} ${66 + (i % 2 ? 2 : -2)}) rotate(${i % 2 ? 5 : -5})`}>
          <rect x="-17.5" y="-15" width="35" height="37" rx="9" fill={dark} stroke="#241758" strokeWidth="4" />
          <rect x="-17.5" y="-17.5" width="35" height="34" rx="9" fill={`url(#dbl-${l})`} />
          <rect x="-13.6" y="-13.6" width="27.2" height="26.2" rx="6" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.4" strokeDasharray="3 3" />
          <text x="0" y="10.5" textAnchor="middle" fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="31" fill="#fff" stroke={dark} strokeWidth="4.5" paintOrder="stroke" strokeLinejoin="round">
            {l}
          </text>
        </g>
      ))}
      <text x="82" y="38" textAnchor="middle" fontFamily="'Grand Hotel', cursive" fontSize="45" fill="#fff" stroke="#2a4aa8" strokeWidth="7" paintOrder="stroke" strokeLinejoin="round">
        Dream
      </text>
      <path d="M170 7a15 15 0 1 0 13 21 12 12 0 1 1-13-21z" fill="#ffe08a" stroke="#2a4aa8" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

export function FridgeDreamsLogo({ width = 150 }: { width?: number }) {
  return (
    <svg viewBox="0 0 220 96" width={width} height={(width * 96) / 220} aria-label="Fridge Dreams">
      <defs>
        <linearGradient id="fdl-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#c9fbe9" />
          <stop offset="1" stopColor="#38b892" />
        </linearGradient>
        <linearGradient id="fdl-d" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#8fe3cb" />
        </linearGradient>
      </defs>
      {/* a little fridge with its light on */}
      <g transform="translate(180 4)">
        <rect x="0" y="0" width="30" height="50" rx="7" fill="url(#fdl-d)" stroke="#0f4f47" strokeWidth="4" />
        <path d="M0 18h30" stroke="#0f4f47" strokeWidth="3" />
        <path d="M23 7v6M23 24v11" stroke="#0f4f47" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M11 30c1.6-3 5-2 4 .8-.8 2-4 3.6-4 3.6s-3.200-1.600-4-3.600c-1-2.800 2.400-3.800 4-.8z" fill="#ff6f9d" />
      </g>
      <text x="92" y="48" textAnchor="middle" fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="46" letterSpacing="1.500" fill="url(#fdl-g)" stroke="#0f4f47" strokeWidth="8" paintOrder="stroke" strokeLinejoin="round">
        FRIDGE
      </text>
      <text x="108" y="87" textAnchor="middle" fontFamily="'Grand Hotel', cursive" fontSize="44" fill="#fff" stroke="#17796a" strokeWidth="7" paintOrder="stroke" strokeLinejoin="round">
        Dreams
      </text>
    </svg>
  );
}

export function DreamWarsLogo({ width = 150 }: { width?: number }) {
  return (
    <svg viewBox="0 0 220 96" width={width} height={(width * 96) / 220} aria-label="Dream Wars">
      <defs>
        <linearGradient id="dwl-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset="0.45" stopColor="#ffd75a" />
          <stop offset="1" stopColor="#ff8a3a" />
        </linearGradient>
        <linearGradient id="dwl-s" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ff8fd0" stopOpacity="0" />
          <stop offset="0.6" stopColor="#ff8fd0" />
          <stop offset="1" stopColor="#8df0ff" />
        </linearGradient>
      </defs>
      {/* a shooting star flies around the word */}
      <path d="M10 82C52 99 150 98 200 48" fill="none" stroke="#3a1270" strokeWidth="11" strokeLinecap="round" />
      <path d="M10 82C52 99 150 98 200 48" fill="none" stroke="url(#dwl-s)" strokeWidth="5" strokeLinecap="round" />
      <text x="108" y="80" textAnchor="middle" fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="55" letterSpacing="1.5" fill="url(#dwl-g)" stroke="#3a1270" strokeWidth="9" paintOrder="stroke" strokeLinejoin="round">
        WARS
      </text>
      <text x="76" y="37" textAnchor="middle" fontFamily="'Grand Hotel', cursive" fontSize="44" fill="#fff" stroke="#8a2fb4" strokeWidth="7" paintOrder="stroke" strokeLinejoin="round">
        Dream
      </text>
      <path d="M194 12l5.600 11.400 12.500 1.800-9 8.800 2.100 12.500-11.200-5.900-11.200 5.900 2.100-12.500-9-8.800 12.500-1.800z" fill="#fff2a0" stroke="#3a1270" strokeWidth="3.600" strokeLinejoin="round" />
    </svg>
  );
}

export function ColorSortLogo({ width = 150 }: { width?: number }) {
  const letters: [string, number, string, string][] = [['C', 31, '#ffb3bf', '#f43d62'], ['o', 66, '#ffd9a0', '#ff8b22'], ['l', 92, '#fff3a8', '#f5bd12'], ['o', 117, '#c9f58a', '#4fb63a'], ['r', 146, '#b5f3ff', '#2d9df0']];
  return (
    <svg viewBox="0 0 220 96" width={width} height={(width * 96) / 220} aria-label="Color Sort">
      <defs>
        {letters.map(([, , a, b], i) => (
          <linearGradient key={i} id={`csl-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.1" stopColor={a} />
            <stop offset="0.8" stopColor={b} />
          </linearGradient>
        ))}
        <linearGradient id="csl-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#ffe3f0" />
          <stop offset="1" stopColor="#ff9cc4" />
        </linearGradient>
      </defs>
      <g textAnchor="middle" fontFamily="'Baloo 2', sans-serif" fontWeight="800" stroke="#5a1740" paintOrder="stroke" strokeLinejoin="round">
        {letters.map(([l, x], i) => (
          <text key={i} x={x} y={45 + (i % 2 ? 1.5 : -1)} fontSize="51" strokeWidth="9" fill={`url(#csl-${i})`}>
            {l}
          </text>
        ))}
        <text x="104" y="89" fontSize="50" letterSpacing="2" strokeWidth="9" fill="url(#csl-s)">
          SORT
        </text>
      </g>
      {/* a tube with three layers and a cat for a stopper */}
      <g stroke="#5a1740" strokeWidth="3.4" strokeLinejoin="round">
        <path d="M178 38h27v36a13.500 13.500 0 0 1-27 0z" fill="#fff" />
        <path d="M181.500 50h20v11h-20z" fill="#ffd92e" stroke="none" />
        <path d="M181.500 60h20v11h-20z" fill="#ff6b8b" stroke="none" />
        <path d="M181.500 70.500h20V74a10 10 0 0 1-20 0z" fill="#4bb0ff" stroke="none" />
        <path d="M178 38h27v36a13.500 13.500 0 0 1-27 0z" fill="none" />
        <path d="M177 34c-3-6-2-18 1-19l7 5.500h13l7-5.500c3 1 4 13 1 19-3 5-26 5-29 0z" fill="#2f2740" />
      </g>
      <path d="M184 30q2.500-3.500 5 0M194 30q2.500-3.500 5 0" fill="none" stroke="#ffe27a" strokeWidth="2.200" strokeLinecap="round" />
      <path d="M185 53v18" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}

const LOGOS: Record<GameId, (p: { width?: number }) => React.JSX.Element> = {
  pawgolf: DudleyGolfLogo,
  dudleyjump: DudleyJumpLogo,
  dreamwars: DreamWarsLogo,
  colorsort: ColorSortLogo,
  dreamblocks: DreamBlocksLogo,
  fridgedreams: FridgeDreamsLogo,
};
export function GameLogo({ game, width }: { game: GameId; width?: number }) {
  const L = LOGOS[game];
  return <L width={width} />;
}

/**
 * Dreamy sky: gradient, drifting clouds, twinkling stars and a soft moon glow.
 * The stars twinkle in two groups: two moving layers instead of one per star.
 */
export function SkyBackdrop({ night = false, dusk = false, stars = 34, clouds = true }: { night?: boolean; /** the deep purple evening of the main menu */ dusk?: boolean; stars?: number; clouds?: boolean }) {
  const pts = useMemo(() => {
    const r = mulberry32(77);
    return Array.from({ length: stars }, () => ({ x: r() * 100, y: r() * 62, s: 0.5 + r() * 1.2, d: r() * 4 }));
  }, [stars]);
  return (
    <div className={`sky ${night ? 'sky-night' : dusk ? 'sky-dusk' : ''}`} aria-hidden>
      <div className="sky-glow" />
      {[0, 1].map((g) => (
        <div key={g} className={`sky-twinkle t${g}`}>
          {pts.map((p, i) => i % 2 === g && <i key={i} className="sky-star" style={{ left: `${p.x}%`, top: `${p.y}%`, transform: `scale(${(p.s * 0.72).toFixed(2)})`, opacity: 0.45 + (p.d / 4) * 0.55 }} />)}
        </div>
      ))}
      {clouds && (
        <>
          <Cloud className="sky-cloud c1" />
          <Cloud className="sky-cloud c2" />
          <Cloud className="sky-cloud c3" />
        </>
      )}
    </div>
  );
}

/** A puffy cartoon cloud for the cat to nap on: round puffs, flat-ish bottom, lilac underside. */
export const PUFFS: [number, number, number][] = [
  [62, 88, 30],
  [118, 70, 48],
  [192, 58, 58],
  [268, 68, 50],
  [330, 86, 32],
  [100, 96, 22],
  [300, 96, 22],
];
export function SleepyCloud() {
  const shape = (
    <>
      {PUFFS.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} />
      ))}
      <rect x={40} y={84} width={320} height={34} rx={17} />
    </>
  );
  return (
    <svg viewBox="0 0 400 128" preserveAspectRatio="xMidYMax meet" aria-hidden>
      <defs>
        <linearGradient id="splash-cloud-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.35" stopColor="#ffffff" />
          <stop offset="1" stopColor="#f3e9ff" />
        </linearGradient>
        <clipPath id="splash-cloud-clip">{shape}</clipPath>
        <filter id="splash-cloud-blur" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <g fill="#e0d0fc" transform="translate(0 7)">{shape}</g>
      <g fill="url(#splash-cloud-g)">{shape}</g>
      {/* where the cat's paws press into the fluff */}
      <g clipPath="url(#splash-cloud-clip)">
        <ellipse cx={196} cy={10} rx={74} ry={12} fill="#c4aef0" opacity={0.55} filter="url(#splash-cloud-blur)" />
      </g>
      <ellipse cx={112} cy={34} rx={18} ry={6} fill="#fff" opacity={0.95} />
      <ellipse cx={272} cy={32} rx={16} ry={5} fill="#fff" opacity={0.9} />
    </svg>
  );
}

export function Cloud({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 80" className={className}>
      <defs>
        <linearGradient id="cl-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#f2e6ff" stopOpacity="0.8" />
        </linearGradient>
      </defs>
      <path d="M30 70c-16 0-24-10-22-20 2-11 14-16 24-13 2-14 16-24 32-20 9-14 32-17 44-4 10-6 28-4 34 9 14-3 30 6 30 21 12 2 18 10 16 18-2 6-8 9-14 9z" fill="url(#cl-g)" />
    </svg>
  );
}
