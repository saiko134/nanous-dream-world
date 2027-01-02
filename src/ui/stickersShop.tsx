/** The stickers that take turns in the shop. Same recipe as the others: see stickers.tsx. */
import type { StickerId } from '../config/stickers';
import { lin, rad, url, word, type Art } from './stickerKit';
import { Head, headEdge, star } from './stickersRoad';

const INK = '#171026';
const FUR = '#2a2140';
const R = { strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const at = (x: number, y: number, s = 1, r = 0) => `translate(${x} ${y}) rotate(${r}) scale(${s})`;
const HEART = 'M0 9 C-14 -1 -11 -12 -4 -11 C-1 -11 0 -8 0 -7 C0 -8 1 -11 4 -11 C11 -12 14 -1 0 9 Z';
const heart = (x: number, y: number, s: number, c: string, r = 0, line = '#7d1240') => <path key={`h${x}-${y}`} d={HEART} transform={at(x, y, s, r)} fill={c} stroke={line} strokeWidth={2.2 / s} strokeLinejoin="round" />;
/** a paw print: one big cushion and four little ones */
const paw = (x: number, y: number, s: number, c: string, r = 0) => (
  <g key={`p${x}-${y}`} transform={at(x, y, s, r)} fill={c}>
    <path d="M0 -3 C5 -3 10 3 9 7.5 C8 11.5 3.5 9.5 0 9.5 C-3.5 9.5 -8 11.5 -9 7.5 C-10 3 -5 -3 0 -3 Z" />
    <ellipse cx="-10" cy="-3.4" rx="3" ry="4.2" transform="rotate(-24 -10 -3.4)" />
    <ellipse cx="-3.8" cy="-8.6" rx="3.1" ry="4.6" transform="rotate(-8 -3.8 -8.6)" />
    <ellipse cx="3.8" cy="-8.6" rx="3.1" ry="4.6" transform="rotate(8 3.8 -8.6)" />
    <ellipse cx="10" cy="-3.4" rx="3" ry="4.2" transform="rotate(24 10 -3.4)" />
  </g>
);
/** a simple happy face, for things that are not a cat */
const face = (x: number, y: number, s: number, ink: string, cheek: string) => (
  <g key={`f${x}`} transform={at(x, y, s)}>
    <circle cx="-9" cy="0" r="3.6" fill={ink} />
    <circle cx="9" cy="0" r="3.6" fill={ink} />
    <circle cx="-10.2" cy="-1.3" r="1.3" fill="#fff" />
    <circle cx="7.8" cy="-1.3" r="1.3" fill="#fff" />
    <path d="M-4.4 3.6 q2.2 3.2 4.4 0 q2.2 3.2 4.4 0" fill="none" stroke={ink} strokeWidth="2.2" {...R} />
    <ellipse cx="-15" cy="5" rx="3.6" ry="2.2" fill={cheek} />
    <ellipse cx="15" cy="5" rx="3.6" ry="2.2" fill={cheek} />
  </g>
);

const TOAST = 'M22 38 L17 14 Q17 7 24 10 L41 21 Q60 16 79 21 L96 10 Q103 7 103 14 L98 38 C112 46 110 62 101 66 L101 98 Q101 110 89 110 L31 110 Q19 110 19 98 L19 66 C10 62 8 46 22 38 Z';
const TOAST_IN = 'M30 44 L25.5 22 L42 31 Q60 26 78 31 L94.5 22 L90 44 C101 50 99 57 91 60 L91 95 Q91 100 86 100 L34 100 Q29 100 29 95 L29 60 C21 57 19 50 30 44 Z';
const CACTUS = 'M43 86 L43 34 C43 14 77 14 77 34 L77 86 Z';
const ARM_L = 'M45 66 L31 66 C18 66 16 56 16 46 C16 35 30 35 30 46 L30 51 L45 51 Z';
const ARM_R = 'M75 58 L89 58 C102 58 104 47 104 37 C104 26 90 26 90 37 L90 43 L75 43 Z';
const POT = 'M30 84 L90 84 L90 94 L85 95 L81 112 Q80 116 76 116 L44 116 Q40 116 39 112 L35 95 L30 94 Z';
const CUP = 'M25 44 L95 44 L86 108 Q85 116 77 116 L43 116 Q35 116 34 108 Z';
const MOON = 'M74 4 C40 6 14 32 14 63 C14 95 41 117 72 115 C88 114 101 107 109 97 C80 103 55 86 52 59 C50 36 59 16 74 4 Z';
const SLICE = 'M12 34 Q60 14 108 34 L66 112 Q60 120 54 112 Z';
const CRUST = 'M8 34 C4 24 12 17 22 18 Q60 5 98 18 C108 17 116 24 112 34 Q109 41 101 38 Q60 24 19 38 Q11 41 8 34 Z';
const DINO = 'M28 62 C24 30 40 12 60 12 C80 12 96 30 92 62 C98 74 100 92 94 106 Q92 114 84 114 L36 114 Q28 114 26 106 C20 92 22 74 28 62 Z';
const BALLOON = 'M60 2 C88 2 104 22 103 44 C102 62 84 74 74 84 L46 84 C36 74 18 62 17 44 C16 22 32 2 60 2 Z';
const NEON_HEAD = 'M30 62 L25 26 Q25 19 31 23 L47 35 Q60 31 73 35 L89 23 Q95 19 95 26 L90 62 C88 82 74 90 60 90 C46 90 32 82 30 62 Z';

export const SHOP_ART: Partial<Record<StickerId, Art>> = {
  /* ---- a ball of wool that won, and the paw that is still in it ---- */
  yarnBall: (g) => ({
    defs: (
      <>
        {rad(g('y'), [[0, '#ffb7d6'], [0.55, '#ff6fa8'], [1, '#cf2f78']], 0.36, 0.3, 0.8)}
        <clipPath id={g('c')}>
          <circle cx="56" cy="56" r="42" />
        </clipPath>
      </>
    ),
    edge: (
      <>
        <circle cx="56" cy="56" r="44" />
        <path d="M84 90 C100 104 116 92 108 82 C102 76 94 84 102 92 C108 100 98 112 82 110 L40 110" fill="none" strokeWidth="18" />
        <path d="M78 22 C88 8 104 6 110 14 C116 24 106 36 92 42 Z" />
      </>
    ),
    art: (
      <>
        <path d="M84 90 C100 104 116 92 108 82 C102 76 94 84 102 92 C108 100 98 112 82 110 L40 110" fill="none" stroke="#8a1a50" strokeWidth="8.6" {...R} />
        <path d="M84 90 C100 104 116 92 108 82 C102 76 94 84 102 92 C108 100 98 112 82 110 L40 110" fill="none" stroke="#ff86b6" strokeWidth="4.6" {...R} />
        <circle cx="56" cy="56" r="44" fill={url(g('y'))} stroke="#8a1a50" strokeWidth="4" />
        <g clipPath={url(g('c'))} fill="none" {...R}>
          <g stroke="#b3246a" strokeWidth="2.6" opacity="0.75">
            <path d="M6 44 C30 18 66 8 92 20 M8 56 C30 30 72 18 102 34 M12 68 C36 42 76 32 106 48 M18 80 C42 56 80 46 106 62" />
            <path d="M26 100 C22 84 30 70 44 62 M40 104 C34 88 42 74 56 66 M54 106 C48 92 56 78 70 70 M68 104 C62 94 70 82 84 75" />
          </g>
          <g stroke="#ffd3e6" strokeWidth="2.2" opacity="0.9">
            <path d="M10 50 C32 24 68 13 96 27 M15 74 C39 49 78 39 106 55 M33 102 C28 86 36 72 50 64 M61 105 C55 93 63 80 77 72" />
          </g>
        </g>
        <path d="M24 42 C28 30 37 22 48 19" stroke="#fff" strokeWidth="5" fill="none" opacity="0.85" {...R} />
        {/* caught in the act */}
        <path d="M118 4 C106 4 90 10 80 24 C74 33 82 46 93 42 C106 37 116 26 122 16 Z" fill={FUR} stroke={INK} strokeWidth="3.2" {...R} />
        <path d="M80 34 l7 -4 M85 41 l6 -6" stroke={INK} strokeWidth="2.4" {...R} />
        <path d="M100 11 C94 14 89 19 86 24" stroke="#6a5a94" strokeWidth="2.6" fill="none" {...R} />
        {star(20, 96, 7, '#ffe27a')}
        {star(104, 60, 5, '#fff')}
      </>
    ),
  }),

  /* ---- a loaf, literally ---- */
  toastCat: (g) => ({
    defs: (
      <>
        {lin(g('c'), [[0, '#d98a3c'], [1, '#9a4f16']])}
        {lin(g('b'), [[0, '#fff0c9'], [1, '#f6cd86']])}
        {lin(g('m'), [[0, '#fff7a8'], [1, '#ffd23f']])}
      </>
    ),
    edge: <path d={TOAST} />,
    art: (
      <>
        <path d={TOAST} fill={url(g('c'))} stroke="#5d2a08" strokeWidth="4" {...R} />
        <path d={TOAST_IN} fill={url(g('b'))} />
        <g fill="#e6b265" opacity="0.8">
          {[[36, 50, 1.9], [84, 48, 1.6], [38, 90, 2], [80, 93, 1.7], [60, 95, 1.5], [88, 80, 1.9], [34, 72, 1.5]].map(([x, y, r]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={r} />
          ))}
        </g>
        {/* butter, on its way down */}
        <path d="M42 34 Q60 28 78 34 L80 46 C80 52 75 52 74 47 C73 55 66 56 66 48 C65 62 56 62 56 50 C55 54 49 54 48 48 C46 52 40 50 41 45 Z" fill={url(g('m'))} stroke="#c98a0c" strokeWidth="2.6" {...R} />
        <path d="M47 37 Q56 33 66 34" stroke="#fff" strokeWidth="3" fill="none" opacity="0.9" {...R} />
        {face(60, 72, 1.28, '#4a210a', '#ff9a86')}
        <path d="M30 78 L18 75 M30 83 L18 85 M90 78 L102 75 M90 83 L102 85" stroke="#4a210a" strokeWidth="2.2" opacity="0.85" {...R} />
        <path d="M23 20 C24 27 25 32 26 37" stroke="#ffd59a" strokeWidth="3" fill="none" {...R} />
        <path d="M24 72 L24 94" stroke="#ffd59a" strokeWidth="2.8" fill="none" opacity="0.8" {...R} />
      </>
    ),
  }),

  /* ---- it means well ---- */
  cactusHug: (g) => ({
    defs: (
      <>
        {lin(g('k'), [[0, '#8fe07a'], [0.5, '#45b866'], [1, '#1f8a5c']])}
        {lin(g('p'), [[0, '#ff9a6b'], [1, '#d9532f']])}
      </>
    ),
    edge: (
      <>
        <path d={CACTUS} />
        <path d={ARM_L} />
        <path d={ARM_R} />
        <path d={POT} />
        <circle cx="60" cy="13" r="10" />
      </>
    ),
    art: (
      <>
        <path d={ARM_L} fill={url(g('k'))} stroke="#0f4f3a" strokeWidth="3.8" {...R} />
        <path d={ARM_R} fill={url(g('k'))} stroke="#0f4f3a" strokeWidth="3.8" {...R} />
        <path d={CACTUS} fill={url(g('k'))} stroke="#0f4f3a" strokeWidth="3.8" {...R} />
        <path d="M44 53 L44 64 M76 45 L76 56" stroke="#3fae64" strokeWidth="5" />
        <path d="M52 24 L52 40 M60 22 L60 36 M68 24 L68 40 M50 72 L50 82 M60 74 L60 82 M70 72 L70 82" stroke="#1d7a52" strokeWidth="2.2" opacity="0.7" {...R} />
        <g stroke="#f3ffe0" strokeWidth="2" {...R}>
          <path d="M20 44 l-4 -2 M23 58 l-3 3 M100 36 l4 -2 M98 50 l3 3 M47 46 l-4 -1 M73 70 l4 1 M47 70 l-4 1 M72 33 l4 -1" />
        </g>
        <path d="M49 30 C50 26 53 23 56 22" stroke="#e5ffc9" strokeWidth="3.4" fill="none" {...R} />
        {face(60, 52, 1.04, '#0d3527', '#ff9dbd')}
        {/* his flower */}
        <g transform="translate(60 13)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-6.4" rx="4.6" ry="6.2" transform={`rotate(${a})`} fill="#ff7fb6" stroke="#9c1f5c" strokeWidth="2" />
          ))}
          <circle r="3.8" fill="#ffdf5a" stroke="#9c1f5c" strokeWidth="1.6" />
        </g>
        <path d={POT} fill={url(g('p'))} stroke="#7a2413" strokeWidth="3.8" {...R} />
        <path d="M31 95 L89 95" stroke="#7a2413" strokeWidth="3" {...R} />
        <path d="M37 88 L56 88" stroke="#ffd0b0" strokeWidth="3" {...R} />
        {heart(60, 106, 0.66, '#fff2e6', 0, '#7a2413')}
        {heart(16, 20, 0.66, '#ff5f93', -14)}
        {heart(104, 12, 0.5, '#ff8fb8', 16)}
      </>
    ),
  }),

  /* ---- he only came for the pearls ---- */
  bobaCat: (g) => ({
    defs: (
      <>
        {lin(g('t'), [[0, '#ffe3c4'], [0.45, '#e9b184'], [1, '#b9744c']])}
        {lin(g('s'), [[0, '#ff8fc4'], [1, '#e23f8c']])}
        <clipPath id={g('c')}>
          <path d={CUP} />
        </clipPath>
      </>
    ),
    edge: (
      <>
        <path d={CUP} />
        <path d="M19 46 C19 20 101 20 101 46 Z" />
        {headEdge(56, 50, 1.22)}
        <path d="M82 46 L94 2" strokeWidth="22" />
      </>
    ),
    art: (
      <>
        <path d="M80 48 L93 3" stroke="#7d1240" strokeWidth="13" {...R} />
        <path d="M80 48 L93 3" stroke={url(g('s'))} strokeWidth="8" {...R} />
        <path d="M83 37 L91 10" stroke="#ffd6e9" strokeWidth="2.6" {...R} />
        <path d={CUP} fill={url(g('t'))} />
        <g clipPath={url(g('c'))}>
          <path d="M20 62 C34 70 46 56 60 64 C74 72 86 58 100 66 L100 52 L20 52 Z" fill="#fff3e2" opacity="0.85" />
          <g fill="#3a1a22" stroke="#1d0a10" strokeWidth="1.6">
            {[[42, 108], [54, 110], [66, 109], [78, 108], [48, 98], [60, 99], [72, 98], [82, 97], [39, 96], [55, 88], [70, 87]].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r="6" />
            ))}
          </g>
          <g fill="#a9747c">
            {[[40, 106], [52, 108], [64, 107], [76, 106], [46, 96], [58, 97], [70, 96], [80, 95], [37, 94], [53, 86], [68, 85]].map(([x, y]) => (
              <circle key={`s${x}${y}`} cx={x} cy={y} r="1.5" />
            ))}
          </g>
        </g>
        <Head x={56} y={50} s={1.22} mood="wild" />
        {/* the edge of the cup lies in front of him */}
        <path d="M21 62 Q56 74 99 62 L95 78 Q56 88 24 78 Z" fill="#e9b184" opacity="0.0" />
        <path d={CUP} fill="none" stroke="#5f2c1c" strokeWidth="4" {...R} />
        <g fill={FUR} stroke={INK} strokeWidth="2.6">
          <path d="M28 66 C28 58 42 58 42 66 L42 72 C42 78 28 78 28 72 Z" />
          <path d="M70 66 C70 58 84 58 84 66 L84 72 C84 78 70 78 70 72 Z" />
        </g>
        <path d="M33 70 l0 4 M37 70 l0 4 M75 70 l0 4 M79 70 l0 4" stroke={INK} strokeWidth="1.8" {...R} />
        <path d="M31 84 L35 106" stroke="#fff" strokeWidth="4.4" opacity="0.7" {...R} />
        {star(108, 70, 6, '#ffe27a')}
        {star(10, 84, 5, '#ff9dbd')}
      </>
    ),
  }),

  /* ---- the best bed there is ---- */
  moonNap: (g) => ({
    defs: (
      <>
        {lin(g('m'), [[0, '#fff6c4'], [0.5, '#ffdc6e'], [1, '#f2a93a']], 1, 1)}
        {lin(g('h'), [[0, '#8f7bff'], [1, '#4a35c4']])}
      </>
    ),
    edge: (
      <>
        <path d={MOON} />
        <path d="M44 82 C48 56 92 54 104 74 C110 88 100 100 84 102 C66 104 46 98 44 82 Z" />
        {headEdge(60, 64, 0.98, -12)}
        <path d="M50 44 C52 20 74 12 92 24 L97 36 Z" />
        <circle cx="98" cy="37" r="6" />
      </>
    ),
    art: (
      <>
        <path d={MOON} fill={url(g('m'))} stroke="#8a4b0c" strokeWidth="4" {...R} />
        <g fill="#eda63a" opacity="0.6">
          <circle cx="32" cy="46" r="5.4" />
          <circle cx="26" cy="68" r="3.6" />
          <circle cx="42" cy="92" r="6" />
          <circle cx="60" cy="106" r="3.4" />
          <circle cx="45" cy="28" r="3.2" />
        </g>
        <path d="M58 13 C40 20 26 36 22 52" stroke="#fffbe6" strokeWidth="4.4" fill="none" {...R} />
        {/* he lies in the hollow, tail over the edge */}
        <path d="M98 88 C112 92 114 106 104 111" fill="none" stroke={INK} strokeWidth="12.6" {...R} />
        <path d="M98 88 C112 92 114 106 104 111" fill="none" stroke={FUR} strokeWidth="7.6" {...R} />
        <path d="M44 82 C48 56 92 54 104 74 C110 88 100 100 84 102 C66 104 46 98 44 82 Z" fill={FUR} stroke={INK} strokeWidth="3.4" {...R} />
        <path d="M80 65 C90 65 97 70 100 77" stroke="#6a5a94" strokeWidth="3" fill="none" opacity="0.8" {...R} />
        <Head x={60} y={64} s={0.98} r={-12} mood="asleep" />
        <path d="M43 50 C46 26 70 10 92 24 C98 28 99 34 97 37 C90 31 84 32 78 42 C68 38 54 41 43 50 Z" fill={url(g('h'))} stroke="#22136e" strokeWidth="3.2" {...R} />
        <path d="M41 52 C50 42 66 38 79 42 L77 49 C66 45 53 48 44 58 Z" fill="#fff" stroke="#22136e" strokeWidth="2.6" {...R} />
        {star(63, 29, 4.6, '#ffe27a')}
        {star(76, 24, 3.4, '#ffe27a')}
        <circle cx="98" cy="38" r="6" fill="#fff" stroke="#22136e" strokeWidth="2.6" />
        {word('z', 98, 66, 0.1, '#fff', '#3b2a6e')}
        {word('z', 106, 62, 15, '#fff', '#3b2a6e', 10)}
        {word('z', 115, 50, 11, '#fff', '#3b2a6e', 14)}
        {star(108, 14, 7, '#ffe27a')}
        {star(10, 20, 6, '#fff')}
        {star(12, 104, 5, '#ffe27a')}
      </>
    ),
  }),

  /* ---- the neighbours love it ---- */
  boomBox: (g) => ({
    defs: (
      <>
        {lin(g('b'), [[0, '#5fe0d8'], [1, '#1f8fb8']])}
        {rad(g('s'), [[0, '#6b5a9c'], [0.6, '#2c2050'], [1, '#150c2c']], 0.45, 0.4, 0.65)}
      </>
    ),
    edge: (
      <>
        <rect x="4" y="34" width="112" height="72" rx="12" />
        <path d="M24 36 L24 20 Q24 12 32 12 L88 12 Q96 12 96 20 L96 36" fill="none" strokeWidth="21" />
      </>
    ),
    art: (
      <>
        <path d="M24 38 L24 20 Q24 12 32 12 L88 12 Q96 12 96 20 L96 38" fill="none" stroke="#10304a" strokeWidth="12" {...R} />
        <path d="M24 38 L24 20 Q24 12 32 12 L88 12 Q96 12 96 20 L96 38" fill="none" stroke="#ffb13d" strokeWidth="6.4" {...R} />
        <path d="M34 11.6 L66 11.6" stroke="#fff0c0" strokeWidth="2.2" {...R} />
        <rect x="4" y="34" width="112" height="72" rx="12" fill={url(g('b'))} stroke="#10304a" strokeWidth="4" />
        <path d="M10 52 L10 46 Q10 40 17 40 L70 40" stroke="#d9fffb" strokeWidth="3.4" fill="none" {...R} />
        {/* two speakers with a paw in the middle */}
        {[30, 90].map((x) => (
          <g key={x}>
            <circle cx={x} cy="76" r="23" fill="#ffd35a" stroke="#10304a" strokeWidth="3.2" />
            <circle cx={x} cy="76" r="17.4" fill={url(g('s'))} stroke="#10304a" strokeWidth="2.4" />
            <circle cx={x} cy="76" r="12.6" fill="none" stroke="#8d7cc8" strokeWidth="1.6" opacity="0.8" />
            {paw(x, 76.4, 0.72, '#ff8fc4')}
            <path d={`M${x - 15} 66 A18 18 0 0 1 ${x - 4} 57.6`} stroke="#fff" strokeWidth="2.6" fill="none" opacity="0.7" {...R} />
          </g>
        ))}
        {/* the tape, and the buttons above it */}
        <rect x="46" y="62" width="28" height="22" rx="4" fill="#fff4dc" stroke="#10304a" strokeWidth="2.8" />
        <path d="M50 70 L70 70" stroke="#ff6fa8" strokeWidth="3" {...R} />
        <circle cx="54" cy="77" r="3.4" fill="#10304a" />
        <circle cx="66" cy="77" r="3.4" fill="#10304a" />
        <circle cx="54" cy="77" r="1.2" fill="#fff" />
        <circle cx="66" cy="77" r="1.2" fill="#fff" />
        {['#ff5b6b', '#ffa03c', '#59d36f', '#9b74ff'].map((c, i) => (
          <rect key={c} x={43 + i * 9} y="45" width="7" height="9" rx="2" fill={c} stroke="#10304a" strokeWidth="2" />
        ))}
        <path d="M52 92 l0 7 M57 90 l0 9 M62 93 l0 6 M67 89 l0 10" stroke="#eafffd" strokeWidth="3" {...R} />
        {/* loud */}
        <g fill="#ffe27a" stroke="#6d3b00" strokeWidth="2.4" {...R}>
          <path d="M104 24 l0 -17 l11 -3 l0 15" fill="none" stroke="#6d3b00" strokeWidth="5.6" />
          <path d="M104 24 l0 -17 l11 -3 l0 15" fill="none" stroke="#ffe27a" strokeWidth="2.6" />
          <ellipse cx="101.4" cy="25" rx="4.6" ry="3.6" />
          <ellipse cx="112.4" cy="20.4" rx="4.6" ry="3.6" />
        </g>
        {star(10, 20, 7, '#ff9dbd')}
      </>
    ),
  }),

  /* ---- it was a whole one ---- */
  pizzaCat: (g) => ({
    defs: (
      <>
        {lin(g('c'), [[0, '#ffe98a'], [1, '#ffb92e']])}
        {lin(g('k'), [[0, '#f0b36a'], [1, '#b8691f']])}
        {rad(g('p'), [[0, '#ff7a5c'], [1, '#c9281f']], 0.4, 0.35, 0.75)}
      </>
    ),
    edge: (
      <>
        <path d={SLICE} />
        <path d={CRUST} />
        {headEdge(60, 22, 0.94)}
        <path d="M40 80 L40 96 M78 78 L78 92" strokeWidth="17" />
      </>
    ),
    art: (
      <>
        <Head x={60} y={22} s={0.94} mood="wild" />
        <path d={SLICE} fill={url(g('c'))} stroke="#8a3d0a" strokeWidth="4" {...R} />
        {/* long threads of cheese */}
        <path d="M31 66 C31 74 34 74 34 82 L34 92 C34 100 44 100 44 92 L44 88 Z" fill={url(g('c'))} stroke="#8a3d0a" strokeWidth="3.4" {...R} />
        <path d="M85 74 L82 78 L82 90 C82 97 73 97 73 90 L73 92 Z" fill={url(g('c'))} stroke="#8a3d0a" strokeWidth="3.4" {...R} />
        <path d="M30 60 L54 104 Q60 112 66 104 L88 62 Z" fill={url(g('c'))} />
        {[[40, 54, 9.6], [74, 50, 10], [59, 80, 9.2]].map(([x, y, r]) => (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill={url(g('p'))} stroke="#7d1410" strokeWidth="2.8" />
            {paw(x, y + 0.6, r / 19, '#ffc9a8')}
          </g>
        ))}
        <g fill="#56b04a" stroke="#1f5a20" strokeWidth="1.8" {...R}>
          <path d="M55 46 q6 -7 11 -1 q-5 6 -11 1 Z" transform="rotate(20 60 46)" />
          <path d="M44 72 q5 -6 10 -1 q-5 5 -10 1 Z" transform="rotate(-50 49 72)" />
          <path d="M70 68 q5 -6 10 -1 q-5 5 -10 1 Z" transform="rotate(30 75 68)" />
        </g>
        <path d={CRUST} fill={url(g('k'))} stroke="#6b3208" strokeWidth="4" {...R} />
        <path d="M18 25 Q40 17 58 16" stroke="#ffe2ae" strokeWidth="4" fill="none" {...R} />
        <g fill="#8f4a12" opacity="0.6">
          <ellipse cx="82" cy="22" rx="6" ry="2.6" transform="rotate(10 82 22)" />
          <ellipse cx="101" cy="28" rx="4" ry="2.4" transform="rotate(20 101 28)" />
        </g>
        {/* his paws hold on */}
        <g fill={FUR} stroke={INK} strokeWidth="2.6">
          <path d="M38 24 C38 16 51 15 51 23 L51 29 C51 35 38 36 38 30 Z" />
          <path d="M69 23 C69 15 82 16 82 24 L82 30 C82 36 69 35 69 29 Z" />
        </g>
        <path d="M43 28 l0 4 M47 28 l0 4 M73 28 l0 4 M77 28 l0 4" stroke={INK} strokeWidth="1.8" {...R} />
        {star(104, 70, 6, '#ffe27a')}
        {star(14, 62, 5, '#fff')}
      </>
    ),
  }),

  /* ---- extinct? him? ---- */
  dinoCat: (g) => ({
    defs: (
      <>
        {lin(g('d'), [[0, '#8fe86a'], [0.55, '#3fbf62'], [1, '#178a5c']])}
        {lin(g('b'), [[0, '#fff6c9'], [1, '#ffd987']])}
      </>
    ),
    edge: (
      <>
        <path d={DINO} />
        <path d="M86 100 C106 104 118 92 117 74 C108 80 100 82 92 80 Z" />
        <path d="M48 16 L60 -2 L72 16 Z M28 34 L16 20 L42 18 Z M92 34 L104 20 L78 18 Z" />
      </>
    ),
    art: (
      <>
        {/* spikes along the back */}
        <g fill="#ffb13d" stroke="#8a3d0a" strokeWidth="3.4" {...R}>
          <path d="M47 18 L60 -2 L73 18 Z" />
          <path d="M29 38 L16 20 L44 18 Z" />
          <path d="M91 38 L104 20 L76 18 Z" />
        </g>
        <path d="M86 104 C108 106 119 92 117 74 C108 81 100 82 90 80 Z" fill={url(g('d'))} stroke="#0c4f38" strokeWidth="3.8" {...R} />
        <path d="M104 97 l9 1 M110 89 l8 -2" stroke="#ffb13d" strokeWidth="5" {...R} />
        <path d={DINO} fill={url(g('d'))} stroke="#0c4f38" strokeWidth="4" {...R} />
        {/* the eyes of the hood */}
        {[44, 76].map((x) => (
          <g key={x}>
            <circle cx={x} cy="24" r="6.6" fill="#fff" stroke="#0c4f38" strokeWidth="2.6" />
            <circle cx={x + (x < 60 ? 1 : -1)} cy="25" r="3" fill={INK} />
          </g>
        ))}
        <path d="M35 30 C32 37 31 44 31 52" stroke="#dcffb8" strokeWidth="3.6" fill="none" {...R} />
        {/* his own face looks out of its mouth */}
        <ellipse cx="60" cy="57" rx="28" ry="23" fill="#0c3a2c" stroke="#0c4f38" strokeWidth="3" />
        <clipPath id={g('m')}>
          <ellipse cx="60" cy="57" rx="27" ry="22" />
        </clipPath>
        <g clipPath={url(g('m'))}>
          <Head x={60} y={61} s={1.16} />
        </g>
        <g fill="#fff" stroke="#0c4f38" strokeWidth="2" {...R}>
          <path d="M40 41 L46 37.4 L46 46 Z M49 36 L56 34.4 L53.6 43 Z M64 34.4 L71 36 L66.4 43 Z M74 37.4 L80 41 L74 46 Z" />
        </g>
        {/* belly, arms and a very small roar */}
        <path d="M42 84 C42 78 78 78 78 84 L80 112 L40 112 Z" fill={url(g('b'))} stroke="#0c4f38" strokeWidth="2.8" {...R} />
        <path d="M43 93 L77 93 M42 102 L78 102" stroke="#e0a950" strokeWidth="2.4" {...R} />
        <path d="M30 82 C22 84 20 92 26 96 C32 98 38 94 38 88 Z M90 82 C98 84 100 92 94 96 C88 98 82 94 82 88 Z" fill={url(g('d'))} stroke="#0c4f38" strokeWidth="3.2" {...R} />
        <path d="M22 93 l-3 3 M26 97 l-2 4 M98 93 l3 3 M94 97 l2 4" stroke="#fff" strokeWidth="2.8" {...R} />
        {word('rawr', 20, 66, 17, '#fff', '#0c4f38', -14)}
      </>
    ),
  }),

  /* ---- there is no plan for coming down ---- */
  balloonCat: (g) => ({
    defs: (
      <>
        {lin(g('r'), [[0, '#ff8f9f'], [1, '#e2335f']])}
        {lin(g('y'), [[0, '#fff2a8'], [1, '#ffbe3a']])}
        {lin(g('w'), [[0, '#e0a25a'], [1, '#9a5a20']])}
        <clipPath id={g('c')}>
          <path d={BALLOON} />
        </clipPath>
      </>
    ),
    edge: (
      <>
        <path d={BALLOON} />
        <path d="M44 84 L46 100 M76 84 L74 100" strokeWidth="15" />
        <rect x="42" y="97" width="36" height="21" rx="6" />
        {headEdge(60, 93, 0.56)}
        <path d="M-2 82 C-4 74 8 70 12 77 C20 73 26 82 18 86 L2 86 Z M98 98 C96 90 108 88 111 94 C118 92 122 100 116 103 L102 103 Z" />
      </>
    ),
    art: (
      <>
        <g fill="#dfe8ff" stroke="#7f8fd6" strokeWidth="2.8" {...R}>
          <path d="M-1 86 C-7 79 4 70 11 76 C19 72 27 82 18 87 Z" />
          <path d="M100 104 C93 97 103 88 110 94 C118 91 124 100 116 104 Z" />
        </g>
        <g clipPath={url(g('c'))}>
          <path d={BALLOON} fill={url(g('r'))} />
          <path d="M60 0 C40 16 34 60 48 86 L60 86 Z" fill={url(g('y'))} />
          <path d="M60 0 C80 16 86 60 72 86 L60 86 Z" fill="#6fd0ff" />
          <path d="M60 0 C52 20 52 62 56 86 L64 86 C68 62 68 20 60 0 Z" fill="#fff6ea" />
          <path d="M10 40 C30 52 90 52 110 40 L110 50 C90 62 30 62 10 50 Z" fill="#7a4fe0" />
          {[26, 43, 60, 77, 94].map((x, i) => star(x, 51 + [-3.4, 0.4, 1.4, 0.4, -3.4][i], 4.4, '#ffe27a', x))}
          <path d="M103 30 C106 54 84 74 74 84 L92 84 L116 40 Z" fill="#3a0a50" opacity="0.18" />
        </g>
        <path d={BALLOON} fill="none" stroke="#5c1238" strokeWidth="4" {...R} />
        <path d="M27 32 C31 20 39 13 48 10" stroke="#fff" strokeWidth="5" fill="none" opacity="0.9" {...R} />
        <path d="M45 85 L46 102 M75 85 L74 102 M54 85 L54 90 M66 85 L66 90" stroke="#5f3410" strokeWidth="2.6" {...R} />
        <path d="M43 80 L77 80 L74 88 L46 88 Z" fill={url(g('y'))} stroke="#5c1238" strokeWidth="3" {...R} />
        <Head x={60} y={97} s={0.56} mood="wild" />
        <path d="M42 102 L78 102 L75 114 Q74 118 70 118 L50 118 Q46 118 45 114 Z" fill={url(g('w'))} stroke="#5f3410" strokeWidth="3.2" {...R} />
        <path d="M44 107 L76 107 M46 112 L74 112 M52 104 L53 117 M60 104 L60 117 M68 104 L67 117" stroke="#6f3f12" strokeWidth="1.8" {...R} />
        <path d="M41 102 L79 102" stroke="#ffd89a" strokeWidth="3.4" {...R} />
      </>
    ),
  }),

  /* ---- it is always dinner ---- */
  crystalBall: (g) => ({
    defs: (
      <>
        {rad(g('o'), [[0, '#ffd9fb'], [0.35, '#c06cf0'], [0.75, '#5a2bb8'], [1, '#2a1070']], 0.42, 0.36, 0.72)}
        {lin(g('k'), [[0, '#fff0a8'], [0.5, '#ffbd3a'], [1, '#b8690f']])}
        {lin(g('f'), [[0, '#ffc06a'], [1, '#f2692a']])}
      </>
    ),
    edge: (
      <>
        <circle cx="60" cy="50" r="44" />
        <path d="M24 88 L96 88 L104 110 Q105 116 98 116 L22 116 Q15 116 16 110 Z" />
      </>
    ),
    art: (
      <>
        <circle cx="60" cy="50" r="44" fill={url(g('o'))} stroke="#1d0a52" strokeWidth="4" />
        {/* mist that turns into something to eat */}
        <g fill="none" {...R}>
          <path d="M24 64 C36 50 46 74 60 62 C74 50 84 72 97 58" stroke="#ff9df0" strokeWidth="6" opacity="0.45" />
          <path d="M28 78 C42 66 52 84 66 74 C78 66 86 78 92 72" stroke="#8fd8ff" strokeWidth="5" opacity="0.5" />
          <path d="M34 28 C46 20 54 32 66 25 C76 19 84 26 88 30" stroke="#ffe0ff" strokeWidth="4" opacity="0.5" />
        </g>
        <g transform="translate(59 48) rotate(-10)">
          <ellipse cx="1" cy="0" rx="33" ry="20" fill="#fff3a8" opacity="0.3" />
          <path d="M-22 0 C-12 -14 10 -14 18 -2 L31 -12 L29 12 L18 3 C10 14 -12 13 -22 0 Z" fill={url(g('f'))} stroke="#7a2c06" strokeWidth="3" {...R} />
          <circle cx="-11" cy="-2.4" r="3.2" fill="#fff" />
          <circle cx="-11.6" cy="-2.4" r="1.6" fill="#1b0b06" />
          <path d="M0 -8 Q5 0 0 8 M8 -6 Q12 0 8 6" stroke="#ffe0b0" strokeWidth="2.6" fill="none" {...R} />
        </g>
        <path d="M25 46 C26 30 36 18 50 14" stroke="#fff" strokeWidth="6" fill="none" opacity="0.95" {...R} />
        <circle cx="24.6" cy="56" r="3" fill="#fff" opacity="0.95" />
        {star(88, 26, 6, '#fff')}
        {star(32, 40, 3.6, '#ffe27a')}
        {star(82, 78, 4.6, '#ffe27a')}
        {/* the foot, with two paws that guard it */}
        <path d="M26 88 Q60 102 94 88 L103 110 Q104 116 97 116 L23 116 Q16 116 17 110 Z" fill={url(g('k'))} stroke="#6d3b00" strokeWidth="4" {...R} />
        <path d="M25 101 Q60 112 95 101" stroke="#fff6cf" strokeWidth="3" fill="none" {...R} />
        <circle cx="60" cy="107" r="5.4" fill="#ff4f8f" stroke="#6d3b00" strokeWidth="2.4" />
        <circle cx="58.4" cy="105.4" r="1.6" fill="#fff" />
        <g fill={FUR} stroke={INK} strokeWidth="2.8">
          <path d="M20 92 C14 82 28 74 35 82 C41 89 35 98 28 97 Z" />
          <path d="M100 92 C106 82 92 74 85 82 C79 89 85 98 92 97 Z" />
        </g>
        <path d="M27 82 l3 4 M33 82 l1 5 M93 82 l-3 4 M87 82 l-1 5" stroke={INK} strokeWidth="2" {...R} />
      </>
    ),
  }),

  /* ---- come in, we never sleep ---- */
  neonCat: (g) => ({
    defs: (
      <>
        {lin(g('b'), [[0, '#2b1a66'], [1, '#120833']])}
        {rad(g('g'), [[0, '#ff4fc3aa'], [1, '#ff4fc300']], 0.5, 0.5, 0.5)}
        {rad(g('h'), [[0, '#37e6ffaa'], [1, '#37e6ff00']], 0.5, 0.5, 0.5)}
      </>
    ),
    edge: (
      <>
        <rect x="6" y="10" width="108" height="106" rx="16" />
        <path d="M34 12 L34 -2 M86 12 L86 -2" strokeWidth="15" />
      </>
    ),
    art: (
      <>
        <path d="M34 12 L34 -2 M86 12 L86 -2" stroke="#0a0420" strokeWidth="6" {...R} />
        <path d="M34 12 L34 -2 M86 12 L86 -2" stroke="#9a8fc8" strokeWidth="2.4" {...R} />
        <rect x="6" y="10" width="108" height="106" rx="16" fill={url(g('b'))} stroke="#0a0420" strokeWidth="4" />
        {/* a wall of bricks that catches the light */}
        <g stroke="#46308f" strokeWidth="1.8" opacity="0.85">
          <path d="M8 30 H112 M8 48 H112 M8 66 H112 M8 84 H112 M8 102 H112" />
          <path d="M28 12 V30 M60 12 V30 M92 12 V30 M16 30 V48 M44 30 V48 M76 30 V48 M104 30 V48 M28 48 V66 M60 48 V66 M92 48 V66 M16 66 V84 M44 66 V84 M76 66 V84 M104 66 V84 M28 84 V102 M60 84 V102 M92 84 V102" />
        </g>
        <ellipse cx="60" cy="54" rx="54" ry="46" fill={url(g('g'))} />
        <ellipse cx="60" cy="102" rx="50" ry="19" fill={url(g('h'))} />
        {/* the tube: a wide glow, the colour, and a white heart */}
        {(
          [
            ['#ff2fb0', 10, 0.35],
            ['#ff5cc8', 5.4, 1],
            ['#fff0fb', 1.9, 1],
          ] as const
        ).map(([c, w, o]) => (
          <g key={w} fill="none" stroke={c} strokeWidth={w} opacity={o} {...R}>
            <path d={NEON_HEAD} />
            <path d="M36 54 L34 36 L44 43 M84 54 L86 36 L76 43" />
          </g>
        ))}
        {(
          [
            ['#ffb400', 8.5, 0.35],
            ['#ffd23f', 4.6, 1],
            ['#fffbe0', 1.6, 1],
          ] as const
        ).map(([c, w, o]) => (
          <g key={w} fill="none" stroke={c} strokeWidth={w} opacity={o} {...R}>
            {/* one eye open, one eye shut */}
            <circle cx="46" cy="59" r="6.4" />
            <path d="M67 61 Q74 53 81 61" />
          </g>
        ))}
        {(
          [
            ['#1ab8ff', 8, 0.35],
            ['#4fe4ff', 4.2, 1],
            ['#f0feff', 1.5, 1],
          ] as const
        ).map(([c, w, o]) => (
          <g key={w} fill="none" stroke={c} strokeWidth={w} opacity={o} {...R}>
            <path d="M53 73 Q56.5 79 60 73 Q63.5 79 67 73" />
            <path d="M28 70 L15 66 M29 77 L16 79 M92 70 L105 66 M91 77 L104 79" />
            {/* OPEN */}
            <path d="M31 98 a5.4 6.4 0 1 0 0.1 0 M45 110.6 L45 98 L50 98 Q55 98 55 101.6 Q55 105.2 50 105.2 L45 105.2 M73 98 L64 98 L64 110.6 L73 110.6 M64 104.3 L71 104.3 M82 110.6 L82 98 L91 110.6 L91 98" />
          </g>
        ))}
      </>
    ),
  }),

  /* ---- one million purrs sold ---- */
  goldDisc: (g) => ({
    defs: (
      <>
        {lin(g('f'), [[0, '#8a5cff'], [0.5, '#5a2fd0'], [1, '#32138c']], 1, 1)}
        {lin(g('d'), [[0, '#fff8c8'], [0.3, '#ffd24a'], [0.52, '#fff2a0'], [0.72, '#f0a520'], [1, '#b86f0c']], 1, 1)}
        {lin(g('p'), [[0, '#fff4bc'], [1, '#e2a02a']])}
      </>
    ),
    edge: <rect x="6" y="2" width="108" height="116" rx="10" />,
    art: (
      <>
        <rect x="6" y="2" width="108" height="116" rx="10" fill={url(g('p'))} stroke="#5f3304" strokeWidth="4" />
        <rect x="13" y="9" width="94" height="102" rx="5" fill={url(g('f'))} stroke="#5f3304" strokeWidth="3" />
        <path d="M11 92 L11 14 Q11 7 18 7 L90 7" stroke="#fffbe2" strokeWidth="2.6" fill="none" {...R} />
        <circle cx="60" cy="50" r="38" fill={url(g('d'))} stroke="#5f3304" strokeWidth="3.4" />
        <g fill="none" stroke="#a8650a" strokeWidth="1.3" opacity="0.65">
          <circle cx="60" cy="50" r="34" />
          <circle cx="60" cy="50" r="30.6" />
          <circle cx="60" cy="50" r="27.2" />
          <circle cx="60" cy="50" r="23.8" />
        </g>
        {/* light turns along with the record */}
        <path d="M60 50 L36 22 A37 37 0 0 1 49 14.6 Z M60 50 L84 78 A37 37 0 0 1 71 85.4 Z" fill="#fff" opacity="0.5" />
        <circle cx="60" cy="50" r="19.6" fill="#ff5f9e" stroke="#5f3304" strokeWidth="2.6" />
        <circle cx="60" cy="50" r="16.4" fill="none" stroke="#ffd0e4" strokeWidth="1.4" />
        <Head x={60} y={53} s={0.56} mood="wild" />
        <rect x="27" y="92" width="66" height="15" rx="3" fill={url(g('p'))} stroke="#5f3304" strokeWidth="2.6" />
        {word('PURR', 60, 103.6, 11.5, '#6a3206', '#ffe9a8')}
        {star(33, 99.6, 4, '#ff5f9e')}
        {star(87, 99.6, 4, '#ff5f9e')}
        {star(22, 20, 6, '#ffe27a')}
        {star(98, 80, 6, '#ffe27a')}
        {star(97, 21, 4, '#fff')}
        {star(22, 80, 4, '#fff')}
        {/* glass in front of it */}
        <path d="M72 9 L96 9 L44 111 L20 111 Z" fill="#fff" opacity="0.1" />
      </>
    ),
  }),
};
