/** The wordmark and the evening sky of the London 2027 pass. */
import { memo, useId, type CSSProperties } from 'react';

const FONT = { fontFamily: "'Baloo 2', sans-serif", fontWeight: 800 } as const;

/** LONDON 2027: the first O is the face of a clock, the second one a coin with a crown */
export const LondonLogo = memo(function LondonLogo({ width = 300, className, style, stacked }: { width?: number | string; /** the year under the name instead of after it */ stacked?: boolean; className?: string; style?: CSSProperties }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const url = (n: string) => `url(#ld${u}${n})`;
  const letters = (p: object) => (
    <g {...FONT} fontSize={82} {...p}>
      <text x="8" y="76" textLength="42" lengthAdjust="spacingAndGlyphs">
        L
      </text>
      <text x="124" y="76" textLength="112" lengthAdjust="spacingAndGlyphs">
        ND
      </text>
      <text x="312" y="76" textLength="58" lengthAdjust="spacingAndGlyphs">
        N
      </text>
    </g>
  );
  const O = [86, 274];
  return (
    <svg viewBox={stacked ? '0 0 382 156' : '0 0 450 108'} width={width} className={`doom-logo london-logo ${className ?? ''}`} style={style} role="img" aria-label="London 2027">
      <defs>
        <linearGradient id={`ld${u}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.15" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#ffe6c0" />
          <stop offset="1" stopColor="#ffb25a" />
        </linearGradient>
        <linearGradient id={`ld${u}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3b8" />
          <stop offset="0.5" stopColor="#ffcf4a" />
          <stop offset="1" stopColor="#c9801c" />
        </linearGradient>
        <linearGradient id={`ld${u}r`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5a5f" />
          <stop offset="1" stopColor="#c00f2c" />
        </linearGradient>
      </defs>
      {letters({ fill: '#1a1040', stroke: '#1a1040', strokeWidth: 21, strokeLinejoin: 'round' })}
      <g fill="#1a1040">
        {O.map((x) => (
          <circle key={x} cx={x} cy="50" r="42" />
        ))}
        {stacked ? <rect x="114" y="86" width="156" height="68" rx="22" /> : <rect x="372" y="8" width="76" height="86" rx="20" />}
      </g>
      {letters({ fill: '#e0203c', stroke: '#e0203c', strokeWidth: 12, strokeLinejoin: 'round' })}
      {letters({ fill: '#3a0a30', stroke: '#3a0a30', strokeWidth: 6, strokeLinejoin: 'round' })}
      {letters({ fill: url('f') })}
      {/* the clock */}
      <circle cx="86" cy="50" r="34" fill={url('g')} />
      <circle cx="86" cy="50" r="28.500" fill="#fffdf2" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const r = i % 3 ? 23.5 : 21.5;
        return (
          <path
            key={i}
            d={`M${86 + Math.sin(a) * r} ${50 - Math.cos(a) * r}L${86 + Math.sin(a) * 26.5} ${50 - Math.cos(a) * 26.5}`}
            stroke="#24307a"
            strokeWidth={i % 3 ? 2.2 : 3.6}
            strokeLinecap="round"
          />
        );
      })}
      <path d="M86 50V31M86 50L98 57" stroke="#24307a" strokeWidth="5" strokeLinecap="round" />
      <circle cx="86" cy="50" r="4" fill="#e0203c" />
      {/* the coin with a crown */}
      <circle cx="274" cy="50" r="34" fill={url('g')} />
      <circle cx="274" cy="50" r="28" fill={url('r')} />
      <path d="M257 63L253 40L265 48L274 33L283 48L295 40L291 63Z" fill={url('g')} stroke="#7a3a08" strokeWidth="2.600" strokeLinejoin="round" />
      <path d="M259 58.500H289" stroke="#7a3a08" strokeWidth="2.200" />
      {[253, 274, 295].map((x, i) => (
        <circle key={x} cx={x} cy={i === 1 ? 31.5 : 38.5} r="3.600" fill="#fffbe6" stroke="#7a3a08" strokeWidth="1.800" />
      ))}
      {/* the year, on the sign of a bus stop */}
      <rect {...(stacked ? { x: 120, y: 92, width: 144, height: 56 } : { x: 378, y: 14, width: 64, height: 74 })} rx="14" fill={url('r')} stroke="#fff3dc" strokeWidth="4" />
      <g {...FONT} fontSize={stacked ? 50 : 34} textAnchor="middle" fill="#fffaf0" stroke="#5a0818" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke">
        {(stacked ? ([['2027', 192, 138]] as const) : ([['20', 410, 48], ['27', 410, 79]] as const)).map(([t, x, y]) => (
          <text key={t} x={x} y={y}>
            {t}
          </text>
        ))}
      </g>
    </svg>
  );
});

const DROPS = [
  { x: 9, y: 20 },
  { x: 24, y: 9 },
  { x: 41, y: 15 },
  { x: 60, y: 7 },
  { x: 77, y: 17 },
  { x: 92, y: 10 },
  { x: 15, y: 38 },
  { x: 86, y: 36 },
  { x: 70, y: 28 },
  { x: 33, y: 29 },
];

/** Dusk over the river: stars, slow mist and lights that rise. Only transforms and opacity move. */
export function LondonSky({ tint = '#ffc65a', embers = 12 }: { tint?: string; rocks?: boolean; embers?: number }) {
  return (
    <div className="doom-sky is-abs ld-sky" style={{ ['--tint' as string]: tint }} aria-hidden>
      <i className="ds-glow" />
      {DROPS.map((d, i) => (
        <i key={i} className="ld-star" style={{ left: `${d.x}%`, top: `${d.y}%`, animationDelay: `-${(i * 0.73) % 4}s`, scale: `${0.7 + (i % 3) * 0.35}` }} />
      ))}
      <i className="ld-mist m1" />
      <i className="ld-mist m2" />
      {Array.from({ length: embers }, (_, i) => (
        <i
          key={`e${i}`}
          className="ds-ember"
          style={{ left: `${(i * 37 + 9) % 97}%`, animationDelay: `-${(i * 1.37) % 7}s`, animationDuration: `${6.5 + (i % 4) * 1.3}s`, scale: `${0.6 + (i % 3) * 0.35}` }}
        />
      ))}
    </div>
  );
}
