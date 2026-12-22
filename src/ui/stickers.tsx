/**
 * The drawings of the podium stickers. Each is a real "die-cut" sticker: the
 * drawing, a thick white border around its own outline and a soft shadow.
 *
 * The white border is the same drawing once more underneath, with a fat white
 * line around every shape. That keeps it sharp at any size and costs no
 * filter, so a podium full of stickers scrolls smoothly on a phone.
 */
import { memo, useId, type CSSProperties, type ReactNode } from 'react';
import { MAX_PLACED, STICKER_SHARE, type PlacedSticker, type StickerId } from '../config/stickers';

/** g(name) = a gradient id that belongs to this one sticker on the page */
type Art = (g: (n: string) => string) => { defs?: ReactNode; edge: ReactNode; art: ReactNode };

const lin = (id: string, stops: [number, string][], x2 = 0, y2 = 1) => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    {stops.map(([o, c]) => (
      <stop key={o} offset={o} stopColor={c} />
    ))}
  </linearGradient>
);
const rad = (id: string, stops: [number, string][], cx = 0.4, cy = 0.35, r = 0.7) => (
  <radialGradient id={id} cx={cx} cy={cy} r={r}>
    {stops.map(([o, c]) => (
      <stop key={o} offset={o} stopColor={c} />
    ))}
  </radialGradient>
);
const url = (id: string) => `url(#${id})`;

/** comic lettering that needs no font: heavy strokes in the game's own typeface */
const word = (t: string, x: number, y: number, size: number, fill: string, line: string, rot = 0, extra?: object) => (
  <text x={x} y={y} fontSize={size} fontWeight={800} fontFamily="'Baloo 2', sans-serif" textAnchor="middle" fill={fill} stroke={line} strokeWidth={size * 0.17} strokeLinejoin="round" paintOrder="stroke" transform={`rotate(${rot} ${x} ${y})`} {...extra}>
    {t}
  </text>
);

const BOOM = 'M60 5 L69 24 L88 11 L87 32 L112 28 L98 46 L117 58 L97 67 L109 87 L86 85 L84 108 L66 93 L54 115 L46 94 L25 106 L28 84 L5 86 L20 68 L3 54 L24 47 L11 27 L34 31 L34 10 L50 23 Z';
const HEART = 'M60 106 C46 95 10 74 10 43 C10 22 26 12 40 12 C50 12 57 18 60 26 C63 18 70 12 80 12 C94 12 110 22 110 43 C110 74 74 95 60 106 Z';
const BOLT = 'M72 4 L22 66 L52 66 L38 116 L98 48 L66 48 L88 4 Z';
const PAW_TOES: [number, number, number, number, number][] = [[24, 52, 12, 16, -22], [45, 28, 13, 18, -8], [75, 28, 13, 18, 8], [96, 52, 12, 16, 22]];
const PAW_PAD = 'M60 54 C76 54 95 76 95 91 C95 104 84 109 74 105 C66 102 54 102 46 105 C36 109 25 104 25 91 C25 76 44 54 60 54 Z';
const MASK = 'M60 6 C88 6 106 24 106 52 C106 72 100 86 92 98 C85 109 74 115 60 115 C46 115 35 109 28 98 C20 86 14 72 14 52 C14 24 32 6 60 6 Z';

const ART: Record<StickerId, Art> = {
  kaboom: (g) => ({
    defs: (
      <>
        {rad(g('a'), [[0, '#fff3a0'], [0.5, '#ffc93d'], [1, '#ff7a1f']], 0.5, 0.45, 0.62)}
        {lin(g('t'), [[0, '#fff'], [1, '#ffe9b0']])}
      </>
    ),
    edge: <path d={BOOM} />,
    art: (
      <>
        <path d={BOOM} fill="#c81d2e" />
        <path d={BOOM} fill={url(g('a'))} transform="translate(60 59) scale(0.83) translate(-60 -59)" stroke="#7d0f1d" strokeWidth="2.5" strokeLinejoin="round" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2 + 0.2;
          return <circle key={i} cx={60 + Math.cos(a) * 33} cy={59 + Math.sin(a) * 30} r={i % 2 ? 2.4 : 1.6} fill="#ff8a2a" />;
        })}
        {word('KA-', 48, 53, 25, url(g('t')), '#7d0f1d', -9)}
        {word('BOOM!', 60, 79, 30, url(g('t')), '#7d0f1d', -9, { textLength: 84, lengthAdjust: 'spacingAndGlyphs' })}
      </>
    ),
  }),
  portal: (g) => ({
    defs: (
      <>
        {rad(g('a'), [[0, '#f4ffd6'], [0.25, '#a8ff6e'], [0.6, '#2bd05a'], [1, '#0a6a34']], 0.5, 0.5, 0.52)}
        {rad(g('b'), [[0, '#0a3b20'], [1, '#04150c']], 0.5, 0.5, 0.5)}
      </>
    ),
    edge: <path d="M60 8 C72 2 86 10 92 18 C104 20 112 34 111 47 C119 58 116 74 107 82 C105 96 92 106 79 106 C68 116 50 116 41 107 C27 107 16 96 14 83 C4 74 3 59 9 48 C8 33 17 21 29 18 C36 9 49 2 60 8 Z" />,
    art: (
      <>
        <path d="M60 8 C72 2 86 10 92 18 C104 20 112 34 111 47 C119 58 116 74 107 82 C105 96 92 106 79 106 C68 116 50 116 41 107 C27 107 16 96 14 83 C4 74 3 59 9 48 C8 33 17 21 29 18 C36 9 49 2 60 8 Z" fill="#0b7a3a" />
        <circle cx="60" cy="59" r="45" fill={url(g('a'))} />
        <g fill="none" strokeLinecap="round">
          <path d="M60 59 C64 52 74 56 73 65 C71 79 50 81 44 67 C37 49 56 34 73 40 C94 48 95 77 78 90" stroke="#eaffc4" strokeWidth="6" />
          <path d="M60 59 C56 66 47 62 47 54 C48 40 67 35 78 46" stroke="#0a6a34" strokeWidth="4" opacity="0.75" />
          <path d="M38 88 C22 76 20 50 36 34" stroke="#d2ff9a" strokeWidth="5" />
          <path d="M28 66 C27 58 28 52 31 46" stroke="#0a6a34" strokeWidth="3" opacity="0.6" />
        </g>
        {/* two eyes look out of it */}
        <g fill="#fff">
          <circle cx="52" cy="60" r="7.5" fill="#07130c" />
          <circle cx="69" cy="60" r="7.5" fill="#07130c" />
          <circle cx="50" cy="57.5" r="2.6" />
          <circle cx="67" cy="57.5" r="2.6" />
        </g>
        <g fill="#d2ff9a">
          <circle cx="20" cy="36" r="3" />
          <circle cx="101" cy="87" r="3.4" />
          <circle cx="98" cy="30" r="2.4" />
          <circle cx="25" cy="92" r="2.4" />
        </g>
      </>
    ),
  }),
  hexHeart: (g) => ({
    defs: (
      <>
        {rad(g('a'), [[0, '#ff8c8c'], [0.45, '#e01638'], [1, '#6d0420']], 0.36, 0.28, 0.85)}
        {lin(g('c'), [[0, '#ffe9a8'], [1, '#d08a24']])}
      </>
    ),
    edge: (
      <>
        <path d={HEART} />
        <path d="M34 20 L30 2 L48 13 L60 0 L72 13 L90 2 L86 20 Z" />
      </>
    ),
    art: (
      <>
        <path d={HEART} fill={url(g('a'))} stroke="#4a0215" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M22 42 C22 30 30 23 39 23" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.75" />
        <g fill="none" stroke="#ffb0a6" strokeWidth="3" strokeLinecap="round" opacity="0.9">
          <path d="M60 60 L77 50 L77 70 L60 80 L43 70 L43 50 Z" />
          <path d="M60 60 L60 80 M60 60 L77 50 M60 60 L43 50" opacity="0.65" />
          <path d="M84 60 C94 54 98 46 98 40 M36 60 C26 54 22 50 21 48" strokeWidth="2.4" opacity="0.6" />
        </g>
        <path d="M34 22 L30 3 L48 14 L60 1 L72 14 L90 3 L86 22 C76 15 66 15 60 24 C54 15 44 15 34 22 Z" fill={url(g('c'))} stroke="#6b3c08" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M60 7 L64 14 L60 20 L56 14 Z" fill="#ff3550" stroke="#6b0a1c" strokeWidth="1.4" />
      </>
    ),
  }),
  meow: (g) => ({
    defs: lin(g('a'), [[0, '#ffffff'], [1, '#e6dcff']]),
    edge: <path d="M60 10 C92 10 116 27 116 52 C116 77 92 92 62 92 C56 92 50 92 45 91 L22 112 L26 85 C12 78 4 66 4 52 C4 27 28 10 60 10 Z" />,
    art: (
      <>
        <path d="M60 10 C92 10 116 27 116 52 C116 77 92 92 62 92 C56 92 50 92 45 91 L22 112 L26 85 C12 78 4 66 4 52 C4 27 28 10 60 10 Z" fill={url(g('a'))} stroke="#241447" strokeWidth="4" strokeLinejoin="round" />
        {word('MWAH-HA', 60, 48, 21, '#37b45f', '#0d3a1e', -5, { textLength: 86, lengthAdjust: 'spacingAndGlyphs' })}
        {word('MEOW!', 61, 76, 29, '#7b46d8', '#241447', -5, { textLength: 84, lengthAdjust: 'spacingAndGlyphs' })}
      </>
    ),
  }),
  thunder: (g) => ({
    defs: (
      <>
        {lin(g('a'), [[0, '#fffbd0'], [0.5, '#ffd83d'], [1, '#ff9a1f']])}
        {lin(g('c'), [[0, '#8fa4d8'], [1, '#465691']])}
      </>
    ),
    edge: (
      <>
        <path d={BOLT} />
        <path d="M20 46 C6 46 4 28 17 25 C18 10 38 6 46 16 C56 4 80 6 84 20 C100 16 112 28 104 40 C102 46 96 48 90 48 L20 48 Z" />
      </>
    ),
    art: (
      <>
        <path d={BOLT} fill="#6b3300" transform="translate(3 3)" opacity="0.35" />
        <path d={BOLT} fill={url(g('a'))} stroke="#8a4a05" strokeWidth="4" strokeLinejoin="round" />
        <path d="M66 58 L82 58 L56 88" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
        <path d="M20 48 C6 47 4 28 17 25 C18 10 38 6 46 16 C56 4 80 6 84 20 C100 16 112 28 104 40 C102 46 96 48 90 48 Z" fill={url(g('c'))} stroke="#232c55" strokeWidth="4" strokeLinejoin="round" />
        <path d="M24 28 C26 18 38 16 44 24 M54 20 C62 13 74 16 77 24" fill="none" stroke="#dfe8ff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        {/* not amused */}
        <path d="M36 31 L46 35 M72 31 L62 35" stroke="#1a2044" strokeWidth="3.6" strokeLinecap="round" />
        <circle cx="43" cy="38" r="3" fill="#1a2044" />
        <circle cx="65" cy="38" r="3" fill="#1a2044" />
      </>
    ),
  }),
  clawMarks: (g) => ({
    defs: lin(g('a'), [[0, '#f0e4ff'], [0.4, '#b98cff'], [1, '#5a1fd0']], 1, 1),
    edge: [0, 1, 2, 3].map((i) => <path key={i} d={CLAW(i)} />),
    art: (
      <>
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={CLAW(i)} fill="#120a26" stroke="#120a26" strokeWidth="5" strokeLinejoin="round" />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={CLAW(i)} fill={url(g('a'))} transform={`translate(${60} ${60}) scale(0.95) translate(-60 -60)`} />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${27 + i * 22} ${26 - (i % 3 === 0 ? 0 : 9)} q3 20 -2 38`} stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.85" />
        ))}
      </>
    ),
  }),
  nightPaw: (g) => ({
    defs: (
      <>
        {rad(g('a'), [[0, '#4a3a86'], [1, '#130c2b']], 0.4, 0.3, 0.8)}
        {lin(g('s'), [[0, '#ffffff'], [1, '#b9b4d6']])}
      </>
    ),
    edge: (
      <>
        <path d={PAW_PAD} />
        {PAW_TOES.map(([x, y, a, b, r]) => (
          <ellipse key={x} cx={x} cy={y} rx={a} ry={b} transform={`rotate(${r} ${x} ${y})`} />
        ))}
        {PAW_TOES.map(([x, y, , b, r]) => (
          <path key={'c' + x} d={`M${x - 6} ${y - b + 4} L${x} ${y - b - 12} L${x + 6} ${y - b + 4} Z`} transform={`rotate(${r} ${x} ${y})`} />
        ))}
      </>
    ),
    art: (
      <>
        {PAW_TOES.map(([x, y, , b, r]) => (
          <path key={'c' + x} d={`M${x - 6} ${y - b + 5} Q${x - 4} ${y - b - 6} ${x} ${y - b - 12} Q${x + 4} ${y - b - 6} ${x + 6} ${y - b + 5} Z`} transform={`rotate(${r} ${x} ${y})`} fill={url(g('s'))} stroke="#3a3260" strokeWidth="1.6" />
        ))}
        {PAW_TOES.map(([x, y, a, b, r]) => (
          <g key={x} transform={`rotate(${r} ${x} ${y})`}>
            <ellipse cx={x} cy={y} rx={a} ry={b} fill={url(g('a'))} stroke="#a77bff" strokeWidth="2.6" />
            <ellipse cx={x} cy={y + 2} rx={a * 0.45} ry={b * 0.5} fill="#a06bff" opacity="0.9" />
          </g>
        ))}
        <path d={PAW_PAD} fill={url(g('a'))} stroke="#a77bff" strokeWidth="2.8" />
        <path d="M60 66 C70 66 82 80 82 89 C82 97 75 98 69 95 C64 93 56 93 51 95 C45 98 38 97 38 89 C38 80 50 66 60 66 Z" fill="#a06bff" opacity="0.92" />
        <path d="M47 82 C49 77 53 73 57 72" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" />
      </>
    ),
  }),
  doomPlanet: (g) => ({
    defs: (
      <>
        {rad(g('a'), [[0, '#9fc4ff'], [0.5, '#4a6fd6'], [1, '#1c2466']], 0.35, 0.3, 0.8)}
        {lin(g('l'), [[0, '#fff3a0'], [0.5, '#ff9a2b'], [1, '#e0341a']])}
      </>
    ),
    edge: (
      <>
        <circle cx="56" cy="64" r="44" />
        <path d="M92 26 L108 18 L114 34 L100 42 Z M80 8 L92 10 L88 21 L77 18 Z M106 50 L116 53 L111 62 L103 59 Z" />
      </>
    ),
    art: (
      <>
        <circle cx="56" cy="64" r="44" fill={url(g('a'))} stroke="#0f1440" strokeWidth="4" />
        <g fill="#58c07a" stroke="#1d5a3a" strokeWidth="1.6">
          <path d="M20 50 C28 40 40 46 38 56 C36 64 24 66 18 62 C16 58 17 54 20 50 Z" />
          <path d="M34 90 C44 80 58 86 58 94 C58 102 46 105 40 102 C34 99 31 95 34 90 Z" />
          <path d="M74 66 C84 62 95 68 94 76 C92 84 80 88 74 82 C69 77 69 69 74 66 Z" />
        </g>
        <path d="M100 60 L82 54 L88 42 L70 46 L66 28 L52 42 L56 56 L42 58 L60 70 L56 84 L72 72 L84 78 L80 64 Z" fill={url(g('l'))} stroke="#7a1408" strokeWidth="3" strokeLinejoin="round" />
        <g fill="#4a6fd6" stroke="#0f1440" strokeWidth="3" strokeLinejoin="round">
          <path d="M92 26 L108 18 L114 34 L100 42 Z" />
          <path d="M80 8 L92 10 L88 21 L77 18 Z" fill="#58c07a" />
          <path d="M106 50 L116 53 L111 62 L103 59 Z" />
        </g>
        <path d="M22 44 C27 34 36 28 44 26" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.7" />
        {/* the planet has noticed */}
        <circle cx="34" cy="74" r="5.4" fill="#fff" stroke="#0f1440" strokeWidth="2" />
        <circle cx="50" cy="77" r="5.4" fill="#fff" stroke="#0f1440" strokeWidth="2" />
        <circle cx="35.5" cy="73" r="2.4" fill="#0f1440" />
        <circle cx="51.5" cy="76" r="2.4" fill="#0f1440" />
        <ellipse cx="41" cy="90" rx="4.4" ry="5.6" fill="#0f1440" transform="rotate(12 41 90)" />
      </>
    ),
  }),
  badFish: (g) => ({
    defs: (
      <>
        {lin(g('a'), [[0, '#d8ffc2'], [0.45, '#5fe07a'], [1, '#148544']])}
        {rad(g('e'), [[0, '#fff'], [0.6, '#ffe46b'], [1, '#e08a14']], 0.4, 0.35, 0.7)}
      </>
    ),
    edge: (
      <>
        <path d="M40 60 L86 60 M52 38 L56 82 M66 36 L70 84 M80 44 L83 76" strokeWidth="26" />
        <path d="M44 24 C18 26 6 44 5 60 C6 76 18 94 44 96 C52 82 52 38 44 24 Z M84 60 L112 30 L104 60 L114 90 Z" />
      </>
    ),
    art: (
      <>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M44 60 L92 60 M56 38 L58 82 M69 36 L71 84 M82 44 L84 76" stroke="#0b4423" strokeWidth="13" />
          <path d="M44 60 L92 60 M56 38 L58 82 M69 36 L71 84 M82 44 L84 76" stroke={url(g('a'))} strokeWidth="7" />
          <path d="M44 60 L92 60 M56 39 L58 81" stroke="#c9ffb8" strokeWidth="6.5" />
          <path d="M69 37 L71 83 M82 45 L84 75" stroke="#7fea8c" strokeWidth="6.5" />
        </g>
        <path d="M86 60 L112 31 L104 60 L113 89 Z" fill={url(g('a'))} stroke="#0b4423" strokeWidth="4" strokeLinejoin="round" />
        <path d="M45 25 C19 27 7 44 6 60 C7 76 19 93 45 95 C52 82 52 38 45 25 Z" fill={url(g('a'))} stroke="#0b4423" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="31" cy="50" r="10.5" fill={url(g('e'))} stroke="#0b4423" strokeWidth="3" />
        <path d="M18 38 L42 46" stroke="#0b4423" strokeWidth="5.5" strokeLinecap="round" />
        <ellipse cx="29.5" cy="51.5" rx="2.6" ry="5.4" fill="#0b2413" />
        <path d="M9 68 L16 73 L20 67 L26 75 L31 69 L37 77 L42 71" fill="none" stroke="#0b4423" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M16 54 C17 47 20 42 23 40" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.75" />
      </>
    ),
  }),
  ironMask: (g) => ({
    defs: (
      <>
        {lin(g('h'), [[0, '#36b268'], [1, '#0c4a28']])}
        {lin(g('m'), [[0, '#f4f8fb'], [0.45, '#b3bfca'], [1, '#66727f']])}
        {rad(g('e'), [[0, '#07130c'], [0.42, '#07130c'], [0.46, '#1fae56'], [0.72, '#7dff9c'], [1, '#148544']], 0.5, 0.5, 0.52)}
      </>
    ),
    edge: (
      <>
        <path d={MASK} />
        <path d="M16 44 L14 4 L46 14 Z M104 44 L106 4 L74 14 Z" />
      </>
    ),
    art: (
      <>
        <path d="M17 44 L15 5 L46 16 Z M103 44 L105 5 L74 16 Z" fill="#1a1526" stroke="#08361b" strokeWidth="3" strokeLinejoin="round" />
        <path d="M21 34 L20 13 L37 20 Z M99 34 L100 13 L83 20 Z" fill="#7a4658" />
        <path d={MASK} fill={url(g('h'))} stroke="#08361b" strokeWidth="4" />
        <path d="M60 19 C81 19 95 32 95 54 C95 76 82 104 60 104 C38 104 25 76 25 54 C25 32 39 19 60 19 Z" fill={url(g('m'))} stroke="#2f3943" strokeWidth="3.4" />
        <circle cx="43" cy="56" r="14.5" fill={url(g('e'))} stroke="#2f3943" strokeWidth="3" />
        <circle cx="77" cy="56" r="14.5" fill={url(g('e'))} stroke="#2f3943" strokeWidth="3" />
        <circle cx="39" cy="51" r="3.8" fill="#fff" />
        <circle cx="73" cy="51" r="3.8" fill="#fff" />
        <path d="M26 43 L55 55 L54 40 C45 32 34 34 26 43 Z M94 43 L65 55 L66 40 C75 32 86 34 94 43 Z" fill="#dfe7ee" stroke="#2f3943" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M55 21 L65 21 L63 60 L57 60 Z" fill="#dfe7ee" stroke="#2f3943" strokeWidth="2" strokeLinejoin="round" />
        <path d="M52 62 L68 62 L60 73 Z" fill="#dfe7ee" stroke="#2f3943" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M43 80 C52 77 68 77 77 80 C75 90 68 96 60 96 C52 96 45 90 43 80 Z" fill="#3a4550" stroke="#2f3943" strokeWidth="2.6" />
        <path d="M50 82.5 L51 88 M57 82 L57 92 M63 82 L63 92 M70 82.5 L69 88" stroke="#0b0f12" strokeWidth="3.4" strokeLinecap="round" />
        <g fill="#eef4f8" stroke="#2f3943" strokeWidth="1">
          {[[34, 35], [86, 35], [31, 74], [89, 74], [38, 88], [82, 88]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.1" />
          ))}
        </g>
      </>
    ),
  }),
};

function CLAW(i: number) {
  const x = 28 + i * 22;
  const y0 = i % 3 === 0 ? 14 : 5;
  const y1 = i % 3 === 0 ? 100 : 113;
  return `M${x + 3} ${y0} C${x + 10} ${y0 + 30} ${x + 5} ${y1 - 34} ${x - 14} ${y1} C${x - 10} ${y1 - 36} ${x - 8} ${y0 + 34} ${x + 3} ${y0} Z`;
}

/** One sticker, `size` pixels wide (or 100 % of its box without a size). */
export const Sticker = memo(function Sticker({ id, size, className, style }: { id: StickerId; size?: number; className?: string; style?: CSSProperties }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { defs, edge, art } = ART[id]((n) => `st${uid}${n}`);
  return (
    <svg className={`sticker ${className ?? ''}`} viewBox="-8 -8 136 136" width={size ?? '100%'} height={size ?? '100%'} style={style} aria-hidden>
      <defs>{defs}</defs>
      <g className="st-shadow" fill="#0a0420" stroke="#0a0420" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" opacity="0.28" transform="translate(1.5 4.5)">
        {edge}
      </g>
      <g fill="#fff" stroke="#fff" strokeWidth="12" strokeLinejoin="round" strokeLinecap="round">
        {edge}
      </g>
      {art}
    </svg>
  );
});

/** All stickers of one podium block, laid over it. */
export function StickerLayer({ list, children }: { list: readonly PlacedSticker[]; children?: ReactNode }) {
  if (!list.length && !children) return null;
  return (
    <span className="sticker-layer">
      {list.slice(0, MAX_PLACED).map((p, i) => (
        <span key={i} className="placed" style={placeStyle(p)}>
          <Sticker id={p.s} />
        </span>
      ))}
      {children}
    </span>
  );
}

/** where a sticker lies on its block: sizes follow the block, whatever its width */
export const placeStyle = (p: PlacedSticker): CSSProperties => ({
  left: `${p.x}%`,
  top: `${p.y}%`,
  width: `${(STICKER_SHARE * p.z).toFixed(1)}%`,
  transform: `translate(-50%, -50%) rotate(${p.r}deg)`,
});
