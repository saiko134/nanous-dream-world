/** The stickers from the big chests of the Dream Road. Same recipe as the others: see stickers.tsx. */
import type { ReactNode } from 'react';
import type { StickerId } from '../config/stickers';
import { lin, rad, url, word, type Art } from './stickerKit';

const INK = '#171026';
const FUR = '#2a2140';
const at = (x: number, y: number, s = 1, r = 0) => `translate(${x} ${y}) rotate(${r}) scale(${s})`;
const EAR = 'M-19 -6 L-18 -28 Q-17 -30 -15 -28.5 L-3 -16 Z';

/** the outline of Dudley's head, for the white border */
export const headEdge = (x: number, y: number, s: number, r = 0) => (
  <g transform={at(x, y, s, r)}>
    <path d={EAR} strokeWidth={12 / s} />
    <path d={EAR} transform="scale(-1 1)" strokeWidth={12 / s} />
    <ellipse rx="22" ry="18" strokeWidth={12 / s} />
  </g>
);
/** Dudley's head; mood: awake, asleep or thrilled */
export function Head({ x, y, s, r = 0, mood = 'awake' }: { x: number; y: number; s: number; r?: number; mood?: 'awake' | 'asleep' | 'wild' }) {
  return (
    <g transform={at(x, y, s, r)} strokeLinecap="round" strokeLinejoin="round">
      {[1, -1].map((m) => (
        <g key={m} transform={`scale(${m} 1)`}>
          <path d={EAR} fill={FUR} stroke={INK} strokeWidth="2.4" />
          <path d="M-15.5 -13 L-15 -23.5 L-8 -16.5 Z" fill="#c26a86" />
        </g>
      ))}
      <ellipse rx="22" ry="18" fill={FUR} stroke={INK} strokeWidth="2.4" />
      <path d="M-15 -9.5 C-10 -15 -3 -16.4 4 -15.6" fill="none" stroke="#6a5a94" strokeWidth="2.6" opacity="0.7" />
      {mood === 'asleep' ? (
        <path d="M-13.5 -1 Q-9 3.5 -4.5 -1 M4.5 -1 Q9 3.5 13.5 -1" fill="none" stroke="#ffd27a" strokeWidth="2.4" />
      ) : (
        [-9, 9].map((x0) => (
          <g key={x0}>
            <circle cx={x0} cy="-1" r="7.2" fill="#ffc24a" stroke={INK} strokeWidth="1.3" />
            <circle cx={x0} cy="-1" r={mood === 'wild' ? 5.9 : 4.7} fill="#140c22" />
            <circle cx={x0 - 2} cy="-3.4" r="2.1" fill="#fff" />
            <circle cx={x0 + 2.2} cy="1.4" r="1" fill="#fff" />
          </g>
        ))
      )}
      <ellipse cx="0" cy="6.4" rx="2.3" ry="1.6" fill="#d9788f" />
      {mood === 'wild' ? <path d="M-4.6 9.6 Q0 16.5 4.6 9.6 Z" fill="#ff8a9d" stroke="#7d2740" strokeWidth="1.2" /> : <path d="M-3.6 9.4 Q-1.8 11.6 0 9.4 Q1.8 11.6 3.6 9.4" fill="none" stroke="#e79aaa" strokeWidth="1.3" />}
      <path d="M-13 6 L-27 3 M-13 8.5 L-27 9.5 M13 6 L27 3 M13 8.5 L27 9.5" stroke="#fff" strokeWidth="1.1" opacity="0.85" />
      <ellipse cx="-14.5" cy="6.4" rx="3" ry="1.8" fill="#ff7fa0" opacity="0.5" />
      <ellipse cx="14.5" cy="6.4" rx="3" ry="1.8" fill="#ff7fa0" opacity="0.5" />
    </g>
  );
}
export const star = (x: number, y: number, r: number, fill = '#ffe27a', key?: string | number): ReactNode => (
  <path key={key ?? `${x}${y}`} d={`M${x} ${y - r} Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y} Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r} Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y} Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r} Z`} fill={fill} />
);

const PETAL = 'M60 58 C42 47 36 24 50 7 Q53 5 56 8 L60 15 L64 8 Q67 5 70 7 C84 24 78 47 60 58 Z';
const WAVE = 'M4 88 C2 58 16 30 44 18 C66 9 92 14 104 32 C110 41 108 52 101 57 C101 47 95 40 86 40 C89 46 88 53 83 57 C81 48 74 44 67 46 C60 50 59 60 65 68 C76 82 98 84 116 76 C116 96 98 114 60 114 C24 114 5 104 4 88 Z';
const ROCKET = 'M60 2 C78 16 84 38 82 60 L78 82 L42 82 L38 60 C36 38 42 16 60 2 Z';
const RAINBOW = ['#ff5b6b', '#ffa03c', '#ffdf4c', '#59d36f', '#45aef8', '#9b74ff'];
const CLOUD = 'M-26 12 C-36 12 -37 -2 -27 -4 C-28 -16 -12 -20 -6 -12 C0 -22 18 -19 18 -6 C30 -8 33 12 21 12 Z';
const SAUCER = 'M4 58 C4 48 30 42 60 42 C90 42 116 48 116 58 C116 70 90 78 60 78 C30 78 4 70 4 58 Z';
const GHOST = 'M20 104 C17 84 16 62 19 44 L17 12 Q18 7 23 10 L41 22 C53 17 67 17 79 22 L97 10 Q102 7 103 12 L101 44 C104 62 103 84 100 104 Q93 116 85 105 Q78 96 72 106 Q60 119 48 106 Q42 96 35 105 Q27 116 20 104 Z';
const ANKH_ARM = 'M60 60 L22 52 Q8 50 8 62 Q8 74 22 72 L60 65 L98 72 Q112 74 112 62 Q112 50 98 52 Z';
const ANKH_LEG = 'M60 60 L54 104 Q52 117 60 117 Q68 117 66 104 Z';
const RUNNER = 'M22 70 C10 66 4 54 8 42 Q10 37 13 41 C14 52 22 58 34 57 C48 50 66 50 80 54 L92 58 L90 74 L106 86 Q110 92 103 93 L84 86 L72 80 L58 82 L40 82 L24 96 Q15 100 17 91 L26 78 Z';

export const ROAD_ART: Partial<Record<StickerId, Art>> = {
  blossom: (g) => ({
    defs: (
      <>
        <radialGradient id={g('a')} gradientUnits="userSpaceOnUse" cx="60" cy="60" r="56">
          <stop offset="0.1" stopColor="#ff5f9e" />
          <stop offset="0.4" stopColor="#ffb3d2" />
          <stop offset="0.85" stopColor="#ffe6f0" />
          <stop offset="1" stopColor="#ff9cc4" />
        </radialGradient>
      </>
    ),
    edge: [0, 1, 2, 3, 4].map((i) => <path key={i} d={PETAL} transform={`rotate(${i * 72} 60 60)`} />),
    art: (
      <>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`rotate(${i * 72} 60 60)`}>
            <path d={PETAL} fill={url(g('a'))} stroke="#c93a78" strokeWidth="3" strokeLinejoin="round" />
            <path d="M60 48 L60 26 M56 46 L52 28 M64 46 L68 28" stroke="#f06fa4" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
            <path d="M49 17 C45 25 46 33 49 39" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.9" />
          </g>
        ))}
        {Array.from({ length: 15 }, (_, i) => {
          const a = (i / 15) * Math.PI * 2 + 0.1;
          const r = i % 3 === 0 ? 24 : i % 3 === 1 ? 18 : 21;
          const [x, y] = [60 + Math.sin(a) * r, 60 - Math.cos(a) * r];
          return (
            <g key={i}>
              <path d={`M60 60 L${x} ${y}`} stroke="#d8407f" strokeWidth="1.5" />
              <circle cx={x} cy={y} r="2.7" fill="#ffd447" stroke="#b8650c" strokeWidth="0.9" />
            </g>
          );
        })}
        <circle cx="60" cy="60" r="6.5" fill="#d32e72" />
        <circle cx="58" cy="58" r="2" fill="#ffc4da" />
      </>
    ),
  }),
  bigWave: (g) => ({
    defs: (
      <>
        {lin(g('w'), [[0, '#6fe0ff'], [0.35, '#2795ea'], [1, '#123a9c']])}
        {rad(g('s'), [[0, '#ffe08a'], [1, '#ff6a3a']], 0.4, 0.35, 0.8)}
      </>
    ),
    edge: (
      <>
        <path d={WAVE} />
        <circle cx="94" cy="24" r="21" />
      </>
    ),
    art: (
      <>
        <circle cx="94" cy="24" r="20" fill={url(g('s'))} stroke="#a02c12" strokeWidth="3" />
        <path d={WAVE} fill={url(g('w'))} stroke="#0c2464" strokeWidth="4" strokeLinejoin="round" />
        <g fill="none" stroke="#a8f0ff" strokeWidth="3.4" strokeLinecap="round" opacity="0.8">
          <path d="M14 86 C14 62 26 42 46 32" />
          <path d="M26 92 C24 72 34 54 50 45" />
          <path d="M40 97 C35 84 40 70 50 60" />
          <path d="M56 100 C52 94 51 86 53 79" />
        </g>
        {/* foam that grabs with little claws */}
        <path d="M34 25 C48 12 76 8 94 21 C108 31 110 48 101 58 C102 48 96 41 87 40 C90 47 88 54 83 58 C82 49 75 44 67 46 C71 38 68 32 60 32 C52 33 47 38 47 44 C42 38 36 38 32 42 C33 36 30 32 24 33 C27 29 30 27 34 25 Z" fill="#fff" stroke="#0c2464" strokeWidth="3" strokeLinejoin="round" />
        <path d="M44 24 C56 17 76 16 90 27" fill="none" stroke="#bfe9ff" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M66 70 C78 82 98 84 115 77 C113 83 110 88 106 92 C92 96 74 90 66 70 Z" fill="#fff" opacity="0.85" />
        <g fill="#fff" stroke="#0c2464" strokeWidth="1.6">
          <circle cx="78" cy="68" r="3.4" />
          <circle cx="90" cy="66" r="2.4" />
          <circle cx="18" cy="24" r="3.4" />
          <circle cx="27" cy="13" r="2.6" />
        </g>
        {/* somebody is riding along */}
        <g transform="translate(62 102) rotate(-6)">
          <path d="M-14 0 C-6 -9 8 -9 15 -1 L24 -8 L23 8 L15 2 C8 9 -6 8 -14 0 Z" fill="#ff8b2c" stroke="#7a2c06" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="-6" cy="-1.5" r="1.9" fill="#1b0b06" />
          <path d="M1 -5 Q4 0 1 5" stroke="#fff" strokeWidth="2.2" fill="none" />
        </g>
      </>
    ),
  }),
  donut: (g) => ({
    defs: (
      <>
        {rad(g('d'), [[0, '#ffd79a'], [0.6, '#e79c4b'], [1, '#b8651f']], 0.5, 0.5, 0.55)}
        {lin(g('i'), [[0, '#ff9fcb'], [1, '#f0468f']])}
      </>
    ),
    edge: (
      <>
        <path d="M18 44 L20 6 L52 20 Z M102 44 L100 6 L68 20 Z" />
        <circle cx="60" cy="66" r="50" />
      </>
    ),
    art: (
      <>
        <path d="M17 46 L20 7 Q21 4 24 6 L52 21 Z M103 46 L100 7 Q99 4 96 6 L68 21 Z" fill={url(g('d'))} stroke="#7a3a0c" strokeWidth="3.6" strokeLinejoin="round" />
        <path d="M24 34 L25.5 15 L41 24 Z M96 34 L94.5 15 L79 24 Z" fill="#ff8fc0" />
        <circle cx="60" cy="66" r="50" fill={url(g('d'))} stroke="#7a3a0c" strokeWidth="4" />
        <path d="M60 21 C88 21 106 40 106 63 C106 74 102 73 99 80 C95 90 88 82 82 90 C76 99 68 96 60 103 C53 108 47 96 40 97 C30 98 30 86 23 83 C15 79 14 72 14 63 C14 40 32 21 60 21 Z" fill={url(g('i'))} stroke="#a8175a" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M24 56 C26 42 36 32 48 28.5" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" opacity="0.8" />
        <g strokeWidth="4.4" strokeLinecap="round">
          {([[62, 30, 20, '#ffe14d'], [78, 34, -40, '#5fe0ff'], [92, 48, 60, '#fff'], [97, 64, 10, '#8dff8a'], [86, 80, -30, '#ffe14d'], [30, 74, 40, '#5fe0ff'], [26, 62, -20, '#8dff8a'], [42, 88, 70, '#fff'], [60, 93, 0, '#5fe0ff'], [74, 86, 35, '#ff5b6b'], [88, 60, -70, '#ff5b6b'], [36, 46, 75, '#ffe14d'], [50, 38, -15, '#8dff8a']] as const).map(([x, y, r, c]) => (
            <path key={`${x}${y}`} d="M-3 0 L3 0" transform={at(x, y, 1, r)} stroke={c} />
          ))}
        </g>
        <circle cx="60" cy="64" r="16.5" fill="#fff" stroke="#a8175a" strokeWidth="3.4" />
        <path d="M44.5 67 A16.5 16.5 0 0 0 75.5 67 Q60 78 44.5 67 Z" fill="#c97a30" stroke="#7a3a0c" strokeWidth="2" strokeLinejoin="round" />
        {/* a very content donut */}
        <g>
          <path d="M34 60 q5 -6 10 0 M76 60 q5 -6 10 0" fill="none" stroke="#5e0a34" strokeWidth="3.6" strokeLinecap="round" />
          <ellipse cx="33" cy="68" rx="5" ry="3" fill="#ff5b86" opacity="0.8" />
          <ellipse cx="87" cy="69" rx="5" ry="3" fill="#ff5b86" opacity="0.8" />
        </g>
      </>
    ),
  }),
  rocketCat: (g) => ({
    defs: (
      <>
        {lin(g('b'), [[0, '#ffffff'], [0.55, '#e4ecfb'], [1, '#9fb0d6']], 1, 0)}
        {lin(g('r'), [[0, '#ff7d6a'], [1, '#d01f3c']])}
        {lin(g('f'), [[0, '#fff7c0'], [0.45, '#ffb52b'], [1, '#ff4b1f']])}
      </>
    ),
    edge: (
      <g transform="rotate(38 60 60)">
        <path d={ROCKET} />
        <path d="M39 56 L18 78 L22 94 L43 82 Z M81 56 L102 78 L98 94 L77 82 Z M46 84 Q60 134 74 84 Z" />
      </g>
    ),
    art: (
      <>
        <g transform="rotate(38 60 60)" strokeLinejoin="round">
          <path d="M44 84 C40 98 52 100 50 112 Q57 108 60 122 Q63 108 70 112 C68 100 80 98 76 84 Z" fill={url(g('f'))} stroke="#b32a08" strokeWidth="2.6" />
          <path d="M53 86 Q53 100 60 108 Q67 100 67 86 Z" fill="#fff" opacity="0.85" />
          <path d="M40 54 L18 78 L22 95 L43 82 Z M80 54 L102 78 L98 95 L77 82 Z" fill={url(g('r'))} stroke="#5d0c22" strokeWidth="3.4" />
          <path d={ROCKET} fill={url(g('b'))} stroke="#2a3566" strokeWidth="4" />
          <path d="M60 2 C70 10 76 19 79.5 30 L40.5 30 C44 19 50 10 60 2 Z" fill={url(g('r'))} stroke="#2a3566" strokeWidth="3" />
          <path d="M41 73 L79 73 L78 82 L42 82 Z" fill={url(g('r'))} stroke="#2a3566" strokeWidth="2.6" />
          <path d="M46 84 L74 84 L71 91 L49 91 Z" fill="#46558c" stroke="#2a3566" strokeWidth="2.6" />
          <circle cx="60" cy="52" r="19.5" fill="#ffd257" stroke="#2a3566" strokeWidth="2.6" />
          <circle cx="60" cy="52" r="15.5" fill="#8fe2ff" stroke="#2a3566" strokeWidth="2.2" />
          <path d="M53 9 C48 14 46 19 45 24" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.75" fill="none" />
        </g>
        <Head x={65} y={56.5} s={0.6} r={10} mood="wild" />
        <path d="M54 43 Q58 38 64 37" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.9" />
        {star(18, 30, 9)}
        {star(38, 12, 6, '#fff')}
        {star(104, 84, 8)}
        {star(88, 104, 5, '#8fe2ff')}
      </>
    ),
  }),
  snowGlobe: (g) => ({
    defs: (
      <>
        {rad(g('s'), [[0, '#5f8ff0'], [0.7, '#2f4fc0'], [1, '#1a2c86']], 0.5, 0.35, 0.7)}
        {lin(g('w'), [[0, '#d79a5c'], [1, '#8a4c1f']])}
        <clipPath id={g('c')}>
          <circle cx="60" cy="50" r="42" />
        </clipPath>
      </>
    ),
    edge: (
      <>
        <circle cx="60" cy="50" r="45" />
        <path d="M26 86 L94 86 L104 114 L16 114 Z" />
      </>
    ),
    art: (
      <>
        <circle cx="60" cy="50" r="44" fill={url(g('s'))} stroke="#14205e" strokeWidth="4" />
        <g clipPath={url(g('c'))}>
          <circle cx="84" cy="26" r="8" fill="#fff4c4" />
          <circle cx="80.5" cy="23.5" r="7" fill="#3f63d4" />
          <path d="M10 78 Q34 60 58 72 Q88 60 112 80 L112 100 L10 100 Z" fill="#cfe2ff" />
          <g fill="#1f8f5c" stroke="#0a4a31" strokeWidth="2" strokeLinejoin="round">
            <path d="M89 34 L76 52 L82 51 L71 66 L79 65 L68 80 L110 80 L99 65 L107 66 L96 51 L102 52 Z" />
          </g>
          <path d="M89 34 L83 43 Q89 46 95 43 Z M80 55 Q89 60 98 55 L95 51 L83 51 Z M74 70 Q89 77 104 70 L100 65 L78 65 Z" fill="#fff" />
          <circle cx="84" cy="62" r="2.3" fill="#ff5b6b" />
          <circle cx="95" cy="75" r="2.3" fill="#ffd84a" />
          <circle cx="93" cy="51" r="2" fill="#ffd84a" />
          <path d="M8 84 Q40 70 68 80 Q92 84 112 78 L112 100 L8 100 Z" fill="#fff" />
        </g>
        <path d="M27 70 Q26 88 45 88 Q64 88 63 70 Z" fill={FUR} stroke={INK} strokeWidth="2.4" clipPath={url(g('c'))} />
        <Head x={45} y={56} s={0.98} />
        <path d="M27 69 Q45 81 63 69 Q66 74 63 77 Q45 88 27 77 Q24 74 27 69 Z" fill="#ff5468" stroke="#7d1226" strokeWidth="2" strokeLinejoin="round" />
        <path d="M54 78 L63 88 L56 92 L48 81 Z" fill="#ff5468" stroke="#7d1226" strokeWidth="2" strokeLinejoin="round" />
        <g fill="#fff">
          {[[24, 32, 2.6], [36, 20, 2], [52, 14, 2.8], [68, 22, 2.2], [70, 42, 2.4], [94, 44, 2], [20, 50, 2], [60, 30, 1.7], [84, 12, 1.8], [100, 58, 2.3]].map(([x, y, r]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={r} />
          ))}
        </g>
        <path d="M24 38 C28 24 39 15 51 12" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" fill="none" opacity="0.75" />
        <circle cx="21.5" cy="48" r="2.8" fill="#fff" opacity="0.75" />
        <path d="M28 88 Q60 100 92 88 L102 109 Q103 114 98 114 L22 114 Q17 114 18 109 Z" fill={url(g('w'))} stroke="#4a230a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M24 98 Q60 109 96 98" stroke="#ffd27a" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        {star(60, 108, 5, '#ffe9a8')}
      </>
    ),
  }),
  goldenAnkh: (g) => ({
    defs: (
      <>
        {lin(g('a'), [[0, '#fff3b0'], [0.4, '#ffc93a'], [1, '#c97a10']])}
        {lin(g('l'), [[0, '#5b8cff'], [1, '#17329c']])}
      </>
    ),
    edge: (
      <>
        <path d="M60 3 C82 3 92 22 86 38 C82 48 72 54 60 62 C48 54 38 48 34 38 C28 22 38 3 60 3 Z" />
        <path d={ANKH_ARM} />
        <path d={ANKH_LEG} />
      </>
    ),
    art: (
      <>
        <path d={ANKH_LEG} fill={url(g('a'))} stroke="#7a4106" strokeWidth="4" strokeLinejoin="round" />
        <path d={ANKH_ARM} fill={url(g('a'))} stroke="#7a4106" strokeWidth="4" strokeLinejoin="round" />
        <path d="M60 3 C82 3 92 22 86 38 C82 48 72 54 60 62 C48 54 38 48 34 38 C28 22 38 3 60 3 Z M60 15 C47 15 42 26 46 35 C49 41 54 44 60 48 C66 44 71 41 74 35 C78 26 73 15 60 15 Z" fillRule="evenodd" fill={url(g('a'))} stroke="#7a4106" strokeWidth="4" strokeLinejoin="round" />
        {/* the eye that sees every treat */}
        <path d="M46 31 Q60 20 74 31 Q60 41 46 31 Z" fill="#fff" stroke="#122a7a" strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="60" cy="30.6" r="5.4" fill="#ffb52b" stroke="#122a7a" strokeWidth="1.6" />
        <ellipse cx="60" cy="30.6" rx="1.8" ry="4.4" fill="#120a26" />
        <g stroke="#7a4106" strokeWidth="1.5">
          {[[16, 62], [104, 62]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="5.4" fill="#18b7a8" />
          ))}
          <path d="M26 58 L33 59.4 L33 64.8 L26 66 Z M94 58 L87 59.4 L87 64.8 L94 66 Z" fill={url(g('l'))} />
          <path d="M36 60 L42 61 L42 63.4 L36 64.4 Z M84 60 L78 61 L78 63.4 L84 64.4 Z" fill="#ff5b45" />
          <path d="M57.4 82 L62.6 82 L63.4 89 L56.6 89 Z" fill={url(g('l'))} />
          <path d="M56.4 92 L63.6 92 L64.4 99 L55.6 99 Z" fill="#ff5b45" />
          <circle cx="60" cy="107" r="4" fill="#18b7a8" />
        </g>
        {/* beetle */}
        <ellipse cx="60" cy="67" rx="11" ry="12.5" fill={url(g('l'))} stroke="#0b1a56" strokeWidth="2.6" />
        <path d="M50 62 Q60 68 70 62 M60 65 L60 79" stroke="#a9c4ff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M52 57 Q60 49 68 57 Q60 62 52 57 Z" fill="#3b66e8" stroke="#0b1a56" strokeWidth="2.2" />
        <path d="M42 12 C38 17 37 24 38.5 31" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" fill="none" opacity="0.85" />
        {star(92, 18, 8, '#fff')}
        {star(26, 88, 6, '#ffe27a')}
        {star(94, 94, 7, '#ffe27a')}
      </>
    ),
  }),
  rainbow: (g) => ({
    defs: lin(g('c'), [[0, '#ffffff'], [1, '#cfdcff']]),
    edge: (
      <>
        <path d="M14 86 A46 46 0 0 1 106 86" fill="none" strokeWidth="42" />
        <path d={CLOUD} transform={at(25, 92, 0.98)} />
        <path d={CLOUD} transform={at(97, 92, 0.98)} />
      </>
    ),
    art: (
      <>
        <path d="M14 86 A46 46 0 0 1 106 86" fill="none" stroke="#3b2a6e" strokeWidth="35" strokeLinecap="butt" />
        {RAINBOW.map((c, i) => (
          <path key={c} d={`M${60 - 60 + i * 5.2} 86 A${60 - i * 5.2} ${60 - i * 5.2} 0 0 1 ${120 - i * 5.2} 86`} transform="translate(60 86) scale(0.99) translate(-60 -86)" fill="none" stroke={c} strokeWidth="5.6" />
        ))}
        <path d="M10 66 A52 52 0 0 1 40 32" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" opacity="0.75" />
        {[25, 97].map((x, k) => (
          <g key={x} transform={at(x, 92, 0.98)}>
            <path d={CLOUD} fill={url(g('c'))} stroke="#3b2a6e" strokeWidth="3.4" strokeLinejoin="round" />
            <path d="M-20 -3 C-20 -10 -12 -13 -8 -9 M0 -12 C6 -15 12 -12 13 -7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            {k ? (
              <path d="M-12 1 q4 4 8 0 M4 1 q4 4 8 0" fill="none" stroke="#3b2a6e" strokeWidth="2.4" strokeLinecap="round" />
            ) : (
              <g fill="#3b2a6e">
                <circle cx="-8" cy="1" r="2.9" />
                <circle cx="8" cy="1" r="2.9" />
                <circle cx="-9" cy="0" r="1" fill="#fff" />
                <circle cx="7" cy="0" r="1" fill="#fff" />
              </g>
            )}
            <path d="M-2.4 4.4 q2.4 3 4.8 0" fill="none" stroke="#3b2a6e" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="-14" cy="5.6" rx="3.2" ry="1.9" fill="#ff9dbd" />
            <ellipse cx="14" cy="5.6" rx="3.2" ry="1.9" fill="#ff9dbd" />
          </g>
        ))}
        {star(60, 62, 10, '#ffd84a')}
        {star(46, 74, 5, '#ff9dbd')}
        {star(74, 76, 6, '#8fd8ff')}
      </>
    ),
  }),
  sushiCat: (g) => ({
    defs: (
      <>
        {lin(g('s'), [[0, '#ffb183'], [0.5, '#ff7d4a'], [1, '#e9502a']])}
        {lin(g('r'), [[0, '#ffffff'], [1, '#d9dcf0']])}
        {lin(g('n'), [[0, '#2f6a4a'], [1, '#0e2a1f']])}
      </>
    ),
    edge: (
      <>
        <path d="M22 66 C10 68 8 90 18 98 C38 108 90 108 106 98 C116 88 112 66 100 64 Z" />
        <path d="M34 46 C54 28 96 28 112 52 C118 62 114 80 106 82 C80 84 50 82 38 80 Z" />
        {headEdge(33, 54, 1.12, -8)}
      </>
    ),
    art: (
      <>
        <path d="M22 66 C10 68 8 90 18 98 C38 108 90 108 106 98 C116 88 112 66 100 64 Z" fill={url(g('r'))} stroke="#6a6f96" strokeWidth="3.4" strokeLinejoin="round" />
        <g fill="none" stroke="#b9bedb" strokeWidth="2.6" strokeLinecap="round">
          <path d="M22 88 l5 2 M34 95 l5 -1 M46 91 l5 2 M56 98 l5 0 M88 94 l5 -2 M98 88 l5 1 M28 97 l4 1 M96 98 l4 -2 M44 99 l3 0" />
        </g>
        {/* the tail sticks out */}
        <path d="M100 86 C114 90 119 78 113 70" fill="none" stroke={INK} strokeWidth="11" strokeLinecap="round" />
        <path d="M100 86 C114 90 119 78 113 70" fill="none" stroke={FUR} strokeWidth="6.6" strokeLinecap="round" />
        <path d="M36 46 C54 28 96 28 111 52 C117 62 113 80 106 82 C82 85 54 83 40 80 Z" fill={url(g('s'))} stroke="#8f2609" strokeWidth="3.8" strokeLinejoin="round" />
        <g fill="none" stroke="#ffe0cd" strokeWidth="3.8" strokeLinecap="round">
          <path d="M55 40 Q67 58 61 81" />
          <path d="M95 41 Q105 58 100 81" />
          <path d="M107 53 Q111 66 109 77" strokeWidth="3" />
        </g>
        <path d="M70 32.5 Q84 32 92 36 Q99 58 95 86 L94 104 Q82 106 70 105.5 L70 84 Q75 58 70 32.5 Z" fill={url(g('n'))} stroke="#06140e" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M76 40 Q80 58 76 82" stroke="#6fc08f" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.7" />
        <Head x={33} y={54} s={1.12} r={-8} mood="asleep" />
        <g stroke={INK} strokeWidth="2.2" fill={FUR}>
          <ellipse cx="24" cy="78" rx="7" ry="5" />
          <ellipse cx="44" cy="78" rx="7" ry="5" />
        </g>
        {word('z', 62, 21, 17, '#fff', '#3b2a6e', 8)}
        {word('z', 76, 12, 12, '#fff', '#3b2a6e', 12)}
      </>
    ),
  }),
  ufo: (g) => ({
    defs: (
      <>
        {lin(g('m'), [[0, '#f4f0ff'], [0.45, '#a993e8'], [1, '#4d3799']])}
        {lin(g('b'), [[0, '#d6ff7a'], [1, '#d6ff7a00']])}
        {rad(g('d'), [[0, '#d9fbff'], [1, '#5cc8f0']], 0.4, 0.3, 0.8)}
      </>
    ),
    edge: (
      <>
        <path d={SAUCER} />
        <path d="M30 46 C30 14 44 2 60 2 C76 2 90 14 90 46 Z" />
        <path d="M40 76 L26 114 L94 114 L80 76 Z" />
      </>
    ),
    art: (
      <>
        <path d="M40 74 L26 114 L94 114 L80 74 Z" fill="#a6e83a" />
        <path d="M46 74 L38 114 L82 114 L74 74 Z" fill="#e6ffa6" />
        {/* the catch */}
        <g transform="translate(60 98) rotate(-24)">
          <path d="M-17 0 C-9 -10 8 -10 15 -1 L25 -9 L24 9 L15 2 C8 10 -9 9 -17 0 Z" fill="#ff8f3a" stroke="#7a2c06" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="-8" cy="-1.6" r="2.6" fill="#fff" />
          <circle cx="-8.4" cy="-1.6" r="1.3" fill="#1b0b06" />
          <path d="M1 -6 Q5 0 1 6" stroke="#ffe0b0" strokeWidth="2.4" fill="none" />
        </g>
        <path d="M31 48 C31 16 45 3 60 3 C75 3 89 16 89 48 Z" fill={url(g('d'))} stroke="#2c1c66" strokeWidth="3.8" />
        <Head x={60} y={36} s={0.92} mood="wild" />
        <path d="M37 32 C38 20 44 12 52 9" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" fill="none" opacity="0.9" />
        <path d={SAUCER} fill={url(g('m'))} stroke="#2c1c66" strokeWidth="4" />
        <path d="M14 55 C24 48 42 46 60 46 C78 46 96 48 106 55 C96 60 78 62 60 62 C42 62 24 60 14 55 Z" fill="#7a5fd0" stroke="#2c1c66" strokeWidth="2.4" />
        <path d="M31 50 Q60 60 89 50" stroke="#d9ccff" strokeWidth="3" fill="none" strokeLinecap="round" />
        {([[20, 63, '#ff5b8a'], [36, 69, '#ffe14d'], [54, 71.5, '#7dff8a'], [72, 71, '#5fd8ff'], [88, 68, '#ffe14d'], [102, 62.5, '#ff5b8a']] as const).map(([x, y, c]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="4.4" fill={c} stroke="#2c1c66" strokeWidth="1.8" />
            <circle cx={x - 1.3} cy={y - 1.4} r="1.3" fill="#fff" />
          </g>
        ))}
        {star(14, 28, 8)}
        {star(106, 24, 6, '#fff')}
        {star(16, 92, 5, '#c9a8ff')}
      </>
    ),
  }),
  treasure: (g) => ({
    defs: (
      <>
        {lin(g('w'), [[0, '#d28846'], [1, '#7a3a12']])}
        {lin(g('o'), [[0, '#fff0a0'], [0.5, '#ffc42e'], [1, '#d07f10']])}
      </>
    ),
    edge: (
      <>
        <path d="M14 48 C12 18 28 6 60 6 C92 6 108 18 106 48 L112 60 L110 112 L10 112 L8 60 Z" />
      </>
    ),
    art: (
      <>
        <path d="M14 50 C12 19 28 6 60 6 C92 6 108 19 106 50 Z" fill={url(g('w'))} stroke="#3e1a05" strokeWidth="4" strokeLinejoin="round" />
        <path d="M22 50 C21 26 34 16 60 16 C86 16 99 26 98 50 Z" fill="#3a1606" />
        <path d="M27 46 C28 30 40 22 60 22 C80 22 92 30 93 46" fill="none" stroke="#6b2f0e" strokeWidth="2.6" />
        <path d="M29 9.5 L33 50 L41 50 L37 7.6 Z M91 9.5 L87 50 L79 50 L83 7.6 Z" fill={url(g('o'))} stroke="#7a4106" strokeWidth="2" />
        <Head x={60} y={40} s={0.95} mood="wild" />
        {/* a mountain of gold */}
        <path d="M12 66 C16 54 26 58 32 53 C40 47 46 56 56 54 C66 50 74 57 82 52 C92 50 100 56 108 66 Z" fill={url(g('o'))} stroke="#7a4106" strokeWidth="3" strokeLinejoin="round" />
        {[[22, 60, -14], [38, 56, 10], [82, 56, -8], [98, 61, 16], [68, 58, 6], [50, 60, -6]].map(([x, y, r]) => (
          <g key={x} transform={at(x, y, 1, r)}>
            <ellipse rx="8" ry="5" fill="#ffe27a" stroke="#a35f08" strokeWidth="1.9" />
            <ellipse rx="4.6" ry="2.6" fill="none" stroke="#d08a18" strokeWidth="1.4" />
          </g>
        ))}
        <path d="M28 46 L35 42 L42 46 L41 53 L35 58 L29 53 Z" fill="#ff4a72" stroke="#7d0f2c" strokeWidth="2" strokeLinejoin="round" />
        <path d="M28 46 L35 49 L42 46 M35 49 L35 58" stroke="#ffb3c4" strokeWidth="1.4" fill="none" />
        <path d="M82 45 L92 45 L96 50 L87 60 L78 50 Z" fill="#4fd8ff" stroke="#0c4c78" strokeWidth="2" strokeLinejoin="round" />
        <path d="M78 50 L96 50 M84 50 L87 60 L90 50" stroke="#d6f7ff" strokeWidth="1.4" fill="none" />
        <path d="M8 64 L112 64 L109 108 Q109 112 105 112 L15 112 Q11 112 11 108 Z" fill={url(g('w'))} stroke="#3e1a05" strokeWidth="4" strokeLinejoin="round" />
        <path d="M12 79 L108 79 M12.6 95 L107.4 95" stroke="#5c290a" strokeWidth="2.4" />
        <path d="M8 63 L112 63 L111.4 72 L8.6 72 Z" fill={url(g('o'))} stroke="#7a4106" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M24 72 L36 72 L36 112 L26 112 Z M96 72 L84 72 L84 112 L94 112 Z" fill={url(g('o'))} stroke="#7a4106" strokeWidth="2.4" />
        <g fill="#7a4106">
          {[80, 92, 104].flatMap((y) => [30.5, 89.5].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.9" />))}
        </g>
        {/* the lock is a paw */}
        <path d="M48 66 L72 66 L72 82 Q72 92 60 95 Q48 92 48 82 Z" fill={url(g('o'))} stroke="#7a4106" strokeWidth="2.8" strokeLinejoin="round" />
        <g fill="#5c290a">
          <ellipse cx="60" cy="84" rx="5.4" ry="4.4" />
          <circle cx="53.4" cy="77.6" r="2.2" />
          <circle cx="58" cy="74" r="2.3" />
          <circle cx="62.8" cy="74" r="2.3" />
          <circle cx="66.8" cy="77.6" r="2.2" />
        </g>
        {star(14, 34, 9, '#fff')}
        {star(106, 38, 8, '#fff')}
      </>
    ),
  }),
  ghostCat: (g) => ({
    defs: (
      <>
        {lin(g('a'), [[0, '#ffffff'], [0.55, '#eef0ff'], [1, '#b7b9f2']])}
        {rad(g('e'), [[0, '#5a4a9a'], [1, '#1c1140']], 0.4, 0.3, 0.8)}
      </>
    ),
    edge: <path d={GHOST} />,
    art: (
      <>
        <path d={GHOST} fill={url(g('a'))} stroke="#3a2a7a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M24 32 L23.5 18 L35 26 Z M96 32 L96.5 18 L85 26 Z" fill="#ffb3d0" />
        <path d="M28 50 C28 38 36 30 46 28" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
        <g>
          {[42, 78].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="55" rx="10" ry="12.5" fill={url(g('e'))} />
              <circle cx={x - 3.4} cy="50" r="3.9" fill="#fff" />
              <circle cx={x + 3.2} cy="60" r="1.9" fill="#fff" />
            </g>
          ))}
        </g>
        <ellipse cx="27" cy="68" rx="6" ry="3.6" fill="#ff9dbd" opacity="0.85" />
        <ellipse cx="93" cy="68" rx="6" ry="3.6" fill="#ff9dbd" opacity="0.85" />
        <path d="M57 65 L63 65 L60 68.4 Z" fill="#ff7fa8" stroke="#3a2a7a" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M52 71 Q60 74 68 71 Q67 86 60 86 Q53 86 52 71 Z" fill="#4a1d5c" stroke="#3a2a7a" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M54.6 79.6 Q60 74.6 65.4 79.6 Q63.6 85 60 85 Q56.4 85 54.6 79.6 Z" fill="#ff7fa8" />
        <path d="M54.6 72.4 L56.4 76 L58.2 73 Z M65.4 72.4 L63.6 76 L61.8 73 Z" fill="#fff" />
        {/* little paws up: boo! */}
        <g fill="#fff" stroke="#3a2a7a" strokeWidth="3">
          <path d="M22 78 C12 72 6 80 12 88 C16 94 24 92 27 88 Z" />
          <path d="M98 78 C108 72 114 80 108 88 C104 94 96 92 93 88 Z" />
        </g>
        <path d="M12 82 l4 2 M12 87 l4 0 M108 82 l-4 2 M108 87 l-4 0" stroke="#3a2a7a" strokeWidth="1.8" strokeLinecap="round" />
        <g fill="none" stroke="#c9cbf8" strokeWidth="3" strokeLinecap="round">
          <path d="M38 92 Q40 84 37 78 M83 92 Q80 84 83 78" />
        </g>
      </>
    ),
  }),
  zoomies: (g) => ({
    defs: (
      <>
        {lin(g('t'), [[0, '#fff6a8'], [1, '#ff9a1f']])}
        {lin(g('d'), [[0, '#ffffff'], [1, '#cdd6ff']])}
      </>
    ),
    edge: (
      <>
        <path d={RUNNER} transform="translate(8 8)" />
        {headEdge(91, 54, 1.0, 6)}
        <path d="M4 32 L60 26 L58 46 L4 60 Z M4 96 L112 96 L112 108 L4 108 Z" />
        <path d="M14 8 L88 4 L88 22 L14 28 Z" />
      </>
    ),
    art: (
      <>
        {/* a rainbow trail and a cloud of dust */}
        <g strokeWidth="5" strokeLinecap="round" fill="none">
          {RAINBOW.slice(0, 5).map((c, i) => (
            <path key={c} d={`M${4 + (i % 2) * 7} ${40 + i * 5} Q34 ${36 + i * 5} 56 ${50 + i * 4.4}`} stroke={c} />
          ))}
        </g>
        <g fill={url(g('d'))} stroke="#3b2a6e" strokeWidth="2.6">
          <circle cx="14" cy="99" r="9" />
          <circle cx="27" cy="102" r="7.5" />
          <circle cx="40" cy="103" r="5.5" />
          <circle cx="66" cy="104" r="4.4" />
          <circle cx="104" cy="104" r="5" />
        </g>
        <path d={RUNNER} transform="translate(8 8)" fill={FUR} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M46 64 C58 60 72 60 82 63" fill="none" stroke="#6a5a94" strokeWidth="3.4" strokeLinecap="round" opacity="0.75" />
        <g fill="#d9788f">
          <ellipse cx="111" cy="98" rx="3.4" ry="2.2" transform="rotate(30 111 98)" />
          <ellipse cx="29" cy="101" rx="3.2" ry="2.2" transform="rotate(-36 29 101)" />
        </g>
        <Head x={91} y={54} s={1.0} r={6} mood="wild" />
        {word('ZOOM!', 50, 24, 25, url(g('t')), '#7d2a06', -4, { textLength: 72, lengthAdjust: 'spacingAndGlyphs' })}
        <path d="M112 30 l6 -8 M116 40 l4 -2 M104 24 l2 -10" stroke="#ffd84a" strokeWidth="3.4" strokeLinecap="round" />
      </>
    ),
  }),
};
