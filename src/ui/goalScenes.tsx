/** The two landscapes behind the tiles on the front page: the hills of the Dream Road, and London at dusk. */

/** a blossom tree, with its foot at x, y */
const Tree = ({ x, y, s = 1, c = ['#f277b4', '#ffa9d2', '#ffd9ec'] }: { x: number; y: number; s?: number; c?: string[] }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-1.800 0c.6-5 .4-9-.6-13h4.800c-1 4-1.200 8-.6 13z" fill="#7b4a6b" />
    <g fill={c[0]}>
      <circle cx="-7" cy="-16" r="7" />
      <circle cx="7" cy="-16" r="7" />
      <circle cx="0" cy="-22" r="9" />
    </g>
    <g fill={c[1]}>
      <circle cx="-8" cy="-18" r="5" />
      <circle cx="5.500" cy="-18" r="5" />
      <circle cx="-1" cy="-24.500" r="6.500" />
    </g>
    <g fill={c[2]}>
      <circle cx="-9" cy="-20" r="2.200" />
      <circle cx="-3" cy="-27" r="2.800" />
      <circle cx="5" cy="-20.500" r="2" />
    </g>
  </g>
);
const Lantern = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx="0" cy="-17" r="13" fill="url(#gs-lamp)" />
    <path d="M0 0v-13" stroke="#4a2f6e" strokeWidth="2" strokeLinecap="round" />
    <rect x="-3" y="-21" width="6" height="7.500" rx="2" fill="#fff0a8" stroke="#4a2f6e" strokeWidth="1.300" />
    <path d="M-4.200-21L0-25l4.200 4z" fill="#4a2f6e" />
  </g>
);

export function RoadScene() {
  return (
    <svg className="go-scene" viewBox="0 0 240 130" preserveAspectRatio="xMaxYMax slice" aria-hidden>
      <defs>
        <linearGradient id="gs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#23277f" />
          <stop offset="0.34" stopColor="#3b5cc4" />
          <stop offset="0.62" stopColor="#58b4d8" />
          <stop offset="0.8" stopColor="#c5f3dc" />
        </linearGradient>
        <linearGradient id="gs-air" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7cffd9" stopOpacity="0" />
          <stop offset="0.35" stopColor="#7cffd9" stopOpacity="0.75" />
          <stop offset="0.7" stopColor="#c79bff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ff9fd8" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="gs-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8ff0a0" />
          <stop offset="0.35" stopColor="#4cc48b" />
          <stop offset="1" stopColor="#1f7f78" />
        </linearGradient>
        <linearGradient id="gs-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#62d6b0" />
          <stop offset="1" stopColor="#2a8f95" />
        </linearGradient>
        <linearGradient id="gs-path" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffd7a0" />
          <stop offset="1" stopColor="#fff6da" />
        </linearGradient>
        <radialGradient id="gs-halo">
          <stop offset="0" stopColor="#fff8d2" stopOpacity="0.98" />
          <stop offset="0.45" stopColor="#ffe08a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd070" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gs-lamp">
          <stop offset="0" stopColor="#ffe89a" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffd070" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-200" width="440" height="130" fill="url(#gs-sky)" />
      <path d="M-200 40C-60 20 30 14 80 32S170 6 240 20V48C190 34 150 60 92 56S-60 60-200 74z" fill="url(#gs-air)" opacity="0.55" />
      <path d="M-200 30C-20 40 60 2 120 16S200 40 240 30V40C200 50 160 30 118 28S-20 54-200 46z" fill="url(#gs-air)" opacity="0.4" />
      <g fill="#fff">
        {[[14, 44, 1], [36, 12, 0.8], [62, 52, 0.9], [96, 40, 0.8], [120, 8, 1.2], [136, 46, 0.8], [150, 20, 1], [172, 10, 0.8], [228, 12, 1.1], [214, 34, 0.8], [80, 6, 0.9]].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} opacity="0.9" />
        ))}
      </g>
      <circle cx="190" cy="72" r="66" fill="url(#gs-halo)" />
      <g fill="#fff4c4" opacity="0.34">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M190 74l-5-78h10z" transform={`rotate(${i * 30 + 8} 190 74)`} />
        ))}
      </g>
      <path d="M-200 84C-120 60-40 88 20 74S90 62 130 76 210 58 240 70V130H-200z" fill="#3f9dc0" opacity="0.8" />
      <path d="M-200 98C-100 74-40 96 24 86S110 74 150 88 222 78 240 82V130H-200z" fill="url(#gs-mid)" />
      <Tree x={14} y={95} s={0.800} />
      <Tree x={34} y={93} s={0.560} c={['#a86be8', '#cb9bff', '#ecd6ff']} />
      <Tree x={112} y={84} s={0.720} />
      <Tree x={132} y={87} s={0.500} c={['#a86be8', '#cb9bff', '#ecd6ff']} />
      <Tree x={233} y={84} s={0.920} c={['#a86be8', '#cb9bff', '#ecd6ff']} />
      <path d="M-200 112C-90 92-20 108 40 100S130 98 160 90 222 88 240 94V130H-200z" fill="url(#gs-near)" />
      <path d="M-200 112C-90 92-20 108 40 100S130 98 160 90 222 88 240 94" fill="none" stroke="#d7ffc4" strokeWidth="1.600" opacity="0.8" />
      <path d="M-200 109C-60 104 10 118 62 111S120 101 172 98l22 8C160 108 140 120 92 124S-60 116-200 126z" fill="#c98a5c" opacity="0.55" transform="translate(0 2.500)" />
      <path d="M-200 109C-60 104 10 118 62 111S120 101 172 98l22 8C160 108 140 120 92 124S-60 116-200 126z" fill="url(#gs-path)" />
      <Lantern x={144} y={101} s={0.860} />
      <Lantern x={6} y={106} s={0.900} />
      <g>
        {[[30, 104, '#ff9fd0'], [76, 104, '#fff1a0'], [104, 101, '#ffffff'], [128, 122, '#ff9fd0'], [152, 118, '#fff1a0'], [20, 126, '#ffffff'], [230, 104, '#ff9fd0'], [160, 126, '#ffffff']].map(([x, y, c]) => (
          <g key={`${x}`} fill={c as string}>
            <circle cx={Number(x) - 1.700} cy={Number(y)} r="1.500" />
            <circle cx={Number(x) + 1.700} cy={Number(y)} r="1.500" />
            <circle cx={Number(x)} cy={Number(y) - 1.700} r="1.500" />
            <circle cx={Number(x)} cy={Number(y) + 1.700} r="1.500" />
            <circle cx={Number(x)} cy={Number(y)} r="1.100" fill="#ffb03a" />
          </g>
        ))}
      </g>
    </svg>
  );
}

const WINDOWS = Array.from({ length: 46 }, (_, i) => [(i * 53) % 236, 82 + ((i * 29) % 30)]);
export function LondonScene() {
  return (
    <svg className="go-scene" viewBox="0 0 240 130" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        <linearGradient id="gl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a1670" />
          <stop offset="0.4" stopColor="#8a2f8f" />
          <stop offset="0.68" stopColor="#ee6f86" />
          <stop offset="0.86" stopColor="#ffc07a" />
        </linearGradient>
        <linearGradient id="gl-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b3a92" />
          <stop offset="1" stopColor="#b9518f" />
        </linearGradient>
        <linearGradient id="gl-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a2380" />
          <stop offset="1" stopColor="#3a1560" />
        </linearGradient>
        <radialGradient id="gl-halo">
          <stop offset="0" stopColor="#fff3cf" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#ffcf86" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffb070" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-200" width="640" height="130" fill="url(#gl-sky)" />
      <g fill="#fff">
        {[[12, 10], [52, 6], [98, 12], [132, 8], [150, 26], [226, 10], [28, 50], [70, 54]].map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i % 2 ? 0.800 : 1.200} opacity="0.85" />
        ))}
      </g>
      <circle cx="192" cy="64" r="60" fill="url(#gl-halo)" />
      <g fill="none" stroke="#ffb7a0" opacity="0.65">
        <circle cx="42" cy="80" r="19" strokeWidth="2" />
        <circle cx="42" cy="80" r="15.500" strokeWidth="0.900" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M42 80V61" strokeWidth="0.700" transform={`rotate(${i * 45} 42 80)`} />
        ))}
        <path d="M42 80L32 112M42 80l10 32" strokeWidth="2" />
      </g>
      <path d="M-200 130V88h204v-8h14v10h14v-6h12v8h20v-14h8v-6h6v6h8v14h14V78l5-12 5 12v18h20V84h18v-9h14v12h22v-8h20v10h196v41z" fill="url(#gl-back)" opacity="0.85" />
      {/* the big clock */}
      <g transform="translate(-27 27)">
        <path d="M108 130V62h15v68z" fill="#6a2a86" />
        <path d="M106 62h19v-3h-19z" fill="#ffcf7a" />
        <path d="M107.500 59V44h16v15z" fill="#7d3596" />
        <circle cx="115.500" cy="51.500" r="5.600" fill="#fff6d0" stroke="#ffcf7a" strokeWidth="1.300" />
        <path d="M115.500 48.500v3l2.300 1.400" stroke="#4a1a60" strokeWidth="1" fill="none" strokeLinecap="round" />
        <path d="M106.500 44h18l-5-9h-8z" fill="#4e1f78" />
        <path d="M112 35l3.500-12 3.500 12z" fill="#4e1f78" />
        <circle cx="115.500" cy="22.500" r="1.300" fill="#ffd56a" />
      </g>
      <path d="M-200 130v-24h204v-7h16v9h18v-12h14v8h22v-6h14v10h26v-8h18v-7h12v11h24v-8h18v10h20v-7h14v10h200v21z" fill="url(#gl-front)" />
      <g fill="#ffd98a">
        {WINDOWS.map(([x, y], i) => (y > 100 || i % 3 ? <rect key={i} x={x} y={Math.max(y, 100) + (i % 4) * 4} width="1.800" height="2.400" rx="0.400" opacity={0.5 + (i % 3) * 0.22} /> : null))}
      </g>
    </svg>
  );
}
