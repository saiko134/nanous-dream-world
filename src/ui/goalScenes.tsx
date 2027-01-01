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

/** lit windows: a block of them, some dark */
const Lit = ({ x, y, cols, rows, dx = 4, dy = 5, w = 1.6, h = 2.4, seed = 1 }: { x: number; y: number; cols: number; rows: number; dx?: number; dy?: number; w?: number; h?: number; seed?: number }) => (
  <g fill="#ffd98a">
    {Array.from({ length: cols * rows }, (_, i) => ((i * 7 + seed * 5) % 11 < 7 ? <rect key={i} x={x + (i % cols) * dx} y={y + Math.floor(i / cols) * dy} width={w} height={h} rx="0.500" opacity={0.6 + ((i * 3 + seed) % 5) * 0.1} /> : null))}
  </g>
);
/** London in the evening: the big wheel, the bridge and Big Ben, with their lights on the river */
export function LondonScene() {
  return (
    <svg className="go-scene" viewBox="0 0 240 125" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        <linearGradient id="gl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c1268" />
          <stop offset="0.34" stopColor="#6a2a93" />
          <stop offset="0.58" stopColor="#d8569a" />
          <stop offset="0.74" stopColor="#ffb07c" />
        </linearGradient>
        <linearGradient id="gl-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a3c98" />
          <stop offset="1" stopColor="#a84a93" />
        </linearGradient>
        <linearGradient id="gl-stone" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffcf8c" />
          <stop offset="0.4" stopColor="#d9843f" />
          <stop offset="1" stopColor="#7a3566" />
        </linearGradient>
        <linearGradient id="gl-hall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8d4470" />
          <stop offset="1" stopColor="#d9854a" />
        </linearGradient>
        <linearGradient id="gl-river" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a2468f" />
          <stop offset="1" stopColor="#35166b" />
        </linearGradient>
        <radialGradient id="gl-halo">
          <stop offset="0" stopColor="#ffe9b8" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#ffbd78" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ff9a78" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gl-pink">
          <stop offset="0" stopColor="#ff8fd0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff8fd0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-200" width="640" height="125" fill="url(#gl-sky)" />
      <g fill="#fff">
        {[[8, 8], [34, 5], [70, 9], [104, 5], [128, 14], [150, 7], [140, 28], [212, 30], [228, 8], [116, 34]].map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i % 2 ? 0.700 : 1.100} opacity="0.85" />
        ))}
      </g>
      <g fill="#ffb9c8" opacity="0.32">
        <path d="M84 46c6-5 12-4 16-1 5-4 12-3 15 1 5-1 9 1 10 3H76c1-2 4-4 8-3z" />
        <path d="M196 44c5-4 10-3 13-1 5-3 11-2 14 2 5-1 9 1 9 3h-44c1-3 4-5 8-4z" />
      </g>
      <circle cx="176" cy="66" r="58" fill="url(#gl-halo)" opacity="0.8" />
      <path d="M-200 98V80h202v-6h12v8h16v-5h10v7h22v-9h7v-5l4-5 4 5v5h7v9h20V72h12v9h16v-4h18v9h56v-8h14v6h210v14z" fill="url(#gl-far)" opacity="0.9" />
      {/* the big wheel */}
      <circle cx="50" cy="66" r="42" fill="url(#gl-pink)" />
      <g fill="none" stroke="#ffc4ea">
        <path d="M50 66L38 98M50 66l12 32" stroke="#e58fd0" strokeWidth="2.600" strokeLinecap="round" />
        <circle cx="50" cy="66" r="27" strokeWidth="2.400" />
        <circle cx="50" cy="66" r="23" strokeWidth="0.900" opacity="0.8" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M50 66V40" strokeWidth="0.800" opacity="0.75" transform={`rotate(${i * 30} 50 66)`} />
        ))}
      </g>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <circle key={i} cx={+(50 + Math.cos(a) * 29).toFixed(2)} cy={+(66 + Math.sin(a) * 29).toFixed(2)} r="2.100" fill={i % 2 ? '#fff2c0' : '#ff9fdc'} stroke="#7b2f86" strokeWidth="0.700" />;
      })}
      <circle cx="50" cy="66" r="3.400" fill="#fff2c0" stroke="#c9589f" strokeWidth="1.200" />
      {/* the houses of parliament */}
      <path d="M118 98V79l2-5 2 5h6l2-5 2 5h6l2-5 2 5h6l2-5 2 5h7v19z" fill="url(#gl-hall)" />
      <path d="M194 98V80l2-5 2 5h6l2-5 2 5h6V70l5-8 5 8v28z" fill="url(#gl-hall)" />
      <Lit x={121} y={82} cols={10} rows={3} dx={3.8} />
      <Lit x={197} y={83} cols={7} rows={3} dx={3.900} seed={3} />
      {/* Big Ben */}
      <g transform="translate(47.500 26) scale(0.735)">
      <circle cx="176" cy="49" r="20" fill="url(#gl-halo)" />
      <path d="M167 98V58h18v40z" fill="url(#gl-stone)" />
      <path d="M170.500 62v34M174 62v34M178 62v34M181.500 62v34" stroke="#fff0c0" strokeWidth="0.900" opacity="0.6" />
      <path d="M165.500 58.500v-3h21v3zM165.500 42v-2.800h21V42z" fill="#ffe2a0" stroke="#8a4560" strokeWidth="0.500" />
      <path d="M166.500 55.500V42h19v13.500z" fill="url(#gl-stone)" />
      <circle cx="176" cy="48.800" r="6" fill="#fffbe4" stroke="#ffcf5a" strokeWidth="1.500" />
      <path d="M176 45.200v3.700l2.600 1.600" stroke="#5a2160" strokeWidth="1.100" fill="none" strokeLinecap="round" />
      <path d="M166.500 39.200l3.500-7h12l3.500 7z" fill="#6a3580" />
      <path d="M170.500 32.200v-3.400h11v3.400z" fill="#ffd98a" />
      <path d="M170 28.800L176 13l6 15.800z" fill="#5a2c7a" />
      <path d="M176 13l6 15.800h-4.500z" fill="#8a4a94" />
      <path d="M176 13.500V8.500" stroke="#ffd56a" strokeWidth="1.200" strokeLinecap="round" />
      <circle cx="176" cy="8" r="1.500" fill="#ffe08a" />
      </g>
      {/* the river with its lights, and the bridge */}
      <rect x="-200" y="98" width="640" height="27" fill="url(#gl-river)" />
      <g stroke="#ffd08a" strokeLinecap="round" opacity="0.75">
        <path d="M168 102h16M170 105.500h11M166 109h17M171 113h9" strokeWidth="1.500" />
        <path d="M122 102h9M138 104.500h12M200 103h12M206 107h9" strokeWidth="1" />
      </g>
      <path d="M34 102h32M38 105.500h22M33 109.500h30M42 114h16" stroke="#ff9fdc" strokeWidth="1.300" strokeLinecap="round" opacity="0.7" />
      <path d="M70 98q6-7 12 0 6-7 12 0 6-7 12 0 6-7 12 0v3h-3q-4-5-7 0h-4q-4-5-7 0h-5q-4-5-7 0h-5q-4-5-7 0h-3z" fill="#6d2f7c" />
      <path d="M68 94.500h52" stroke="#ffc98a" strokeWidth="1.800" />
      <g fill="#fff0b8">
        {[72, 84, 96, 108, 118].map((x) => (
          <circle key={x} cx={x} cy="91.500" r="1.300" />
        ))}
      </g>
    </svg>
  );
}
