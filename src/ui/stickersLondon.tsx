/** The stickers of the London 2027 pass. Same recipe as the others: see stickers.tsx. */
import type { ReactNode } from 'react';
import type { StickerId } from '../config/stickers';
import { lin, rad, url, word, type Art } from './stickerKit';
import { Head, headEdge, star } from './stickersRoad';

const INK = '#171026';
const R = { strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

/* ---------------- a double-decker, seen from the side ---------------- */

const BUS = 'M10 34 Q10 18 26 18 L98 18 Q110 18 111 30 L113 58 Q115 62 115 70 L115 90 Q115 96 109 96 L12 96 Q6 96 6 90 L6 60 Q6 56 9 55 Z';
interface Paint {
  id: string;
  body: [string, string];
  dark: string;
  band: string;
  glass: [string, string];
  sign: string;
  /** what sits behind the windows upstairs */
  up?: ReactNode;
  down?: ReactNode;
}
const LOW = 'translate(8 18) scale(0.86)';
const wheel = (x: number): ReactNode => (
  <g key={x}>
    <circle cx={x} cy="96" r="12" fill="#221b30" stroke={INK} strokeWidth="2.6" />
    <circle cx={x} cy="96" r="6" fill="#e9e4f4" />
    <circle cx={x} cy="96" r="2.4" fill="#7a7292" />
  </g>
);
const Bus = ({ p, g }: { p: Paint; g: (n: string) => string }) => (
  <g {...R}>
    <path d={BUS} fill={url(g('b'))} stroke={p.dark} strokeWidth="3.4" />
    <path d="M22 23 Q60 20 97 23" stroke="#fff" strokeWidth="3" fill="none" opacity="0.6" />
    {/* windows upstairs and downstairs */}
    {[14, 36.5, 59, 81.5].map((x) => (
      <rect key={x} x={x} y="28" width="19.5" height="22" rx="4" fill={url(g('w'))} stroke={p.dark} strokeWidth="2" />
    ))}
    <path d="M104 29 Q106 29 106.500 32 L108 50 L104 50 Z" fill={url(g('w'))} stroke={p.dark} strokeWidth="2" />
    {p.up}
    <rect x="6.500" y="54.500" width="106" height="8" fill={p.band} />
    <rect x="26" y="54" width="62" height="9.500" rx="3" fill="#1a1426" />
    {word(p.sign, 57, 61.6, 8.4, '#ffd84a', '#1a1426')}
    {[14, 36.5, 59].map((x) => (
      <rect key={x} x={x} y="67" width="19.500" height="16" rx="3.500" fill={url(g('w'))} stroke={p.dark} strokeWidth="2" />
    ))}
    {p.down}
    {/* the door, and the lamp in front */}
    <rect x="83" y="67" width="17" height="27" rx="3" fill={url(g('w'))} stroke={p.dark} strokeWidth="2" />
    <path d="M91.500 68 V93" stroke={p.dark} strokeWidth="1.600" />
    <path d="M104 68 L112 68 L112.500 80 L104 80 Z" fill={url(g('w'))} stroke={p.dark} strokeWidth="2" />
    <circle cx="111" cy="88" r="4" fill="#fff3b0" stroke={p.dark} strokeWidth="1.800" />
    <path d="M7 86 H81" stroke={p.dark} strokeWidth="1.600" opacity="0.4" />
    {wheel(28)}
    {wheel(74)}
    {[14, 36.5, 59, 81.5].map((x) => (
      <path key={x} d={`M${x + 4} 46 L${x + 11} 31`} stroke="#fff" strokeWidth="2.400" opacity="0.55" />
    ))}
  </g>
);
const busArt =
  (p: Paint, more?: { edge?: ReactNode; behind?: ReactNode; front?: ReactNode; defs?: (g: (n: string) => string) => ReactNode }): Art =>
  (g) => ({
    defs: (
      <>
        {lin(g('b'), [
          [0, p.body[0]],
          [1, p.body[1]],
        ])}
        {lin(g('w'), [
          [0, p.glass[0]],
          [1, p.glass[1]],
        ])}
        {more?.defs?.(g)}
      </>
    ),
    // (a little lower and smaller when something sticks out above the roof)
    edge: (
      <g transform={more?.edge ? LOW : undefined}>
        <path d={BUS} />
        <circle cx="28" cy="96" r="12" />
        <circle cx="74" cy="96" r="12" />
        {more?.edge}
      </g>
    ),
    art: (
      <g transform={more?.edge ? LOW : undefined}>
        {more?.behind}
        <Bus p={p} g={g} />
        {more?.front}
      </g>
    ),
  });

/** a cat behind a window: only his head */
const peek = (x: number, y: number, s = 0.36, mood: 'awake' | 'asleep' | 'wild' = 'awake') => <Head key={x} x={x} y={y} s={s} mood={mood} />;
const HEART = 'M0 9 C-14 -1 -11 -12 -4 -11 C-1 -11 0 -8 0 -7 C0 -8 1 -11 4 -11 C11 -12 14 -1 0 9 Z';
const heart = (x: number, y: number, s: number, c: string, r = 0) => (
  <path key={`${x}${y}`} d={HEART} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} fill={c} stroke="#8a1238" strokeWidth={2 / s} strokeLinejoin="round" />
);

const POT = 'M26 60 C24 40 42 32 60 32 C78 32 96 40 94 60 C93 84 80 98 60 98 C40 98 27 84 26 60 Z';
const SPOUT = 'M92 62 C104 60 104 42 114 38 L118 46 C110 52 110 76 90 80 Z';
const EARPOT = 'M28 50 C8 44 6 84 34 82 L32 74 C17 75 18 55 29 58 Z';
const BRIDGE_T = 'M0 0 L0 -44 L4 -44 L4 -52 L8 -62 L12 -52 L12 -44 L16 -44 L16 0 Z';
const BOOK = 'M12 30 Q36 18 60 30 Q84 18 108 30 L108 96 Q84 84 60 96 Q36 84 12 96 Z';
const BROLLY = 'M6 56 C8 22 34 6 60 6 C86 6 112 22 114 56 Q105 46 96 56 Q87 46 78 56 Q69 46 60 56 Q51 46 42 56 Q33 46 24 56 Q15 46 6 56 Z';
const FLASK = 'M46 8 L74 8 L74 16 L70 18 L70 42 C96 56 104 78 96 96 C90 110 76 114 60 114 C44 114 30 110 24 96 C16 78 24 56 50 42 L50 18 L46 16 Z';
const TRI = 'M60 6 Q65 6 68 11 L113 92 Q117 101 107 102 L13 102 Q3 101 7 92 L52 11 Q55 6 60 6 Z';

export const LONDON_ART: Partial<Record<StickerId, Art>> = {
  redBus: busArt({ id: 'red', body: ['#ff4a4a', '#c8102e'], dark: '#6d0a1c', band: '#fff3dc', glass: ['#dff6ff', '#8fd0f4'], sign: '27 NAPTON' }, { front: <>{peek(46, 44, 0.42)}</> }),
  nightBus: busArt(
    { id: 'night', body: ['#4a4ad0', '#1f1a78'], dark: '#0e0c40', band: '#ffd84a', glass: ['#fff6c0', '#ffc24a'], sign: 'N1 DREAMS' },
    {
      edge: <path d="M92 -2 A15 15 0 1 0 108 18 A12 12 0 1 1 92 -2 Z" />,
      behind: (
        <>
          <path d="M92 -2 A15 15 0 1 0 108 18 A12 12 0 1 1 92 -2 Z" fill="#ffe27a" stroke="#8a5a10" strokeWidth="2.600" strokeLinejoin="round" />
        </>
      ),
      front: (
        <>
          {peek(24, 44, 0.4, 'asleep')}
          {peek(69, 44, 0.4, 'asleep')}
          {word('z', 38, 26, 11, '#fff', '#0e0c40', 8)}
          {word('z', 80, 26, 10, '#fff', '#0e0c40', 10)}
          {star(14, 78, 5, '#fff', 'a')}
          {star(108, 63, 4, '#fff', 'b')}
        </>
      ),
    },
  ),
  partyBus: busArt(
    { id: 'party', body: ['#ff7fd0', '#8f3fe0'], dark: '#4a1478', band: '#7dffd8', glass: ['#fff', '#ffc4f4'], sign: 'PURRTY!' },
    {
      edge: (
        <>
          {headEdge(34, 10, 0.62, -8)}
          {headEdge(80, 9, 0.66, 8)}
          <circle cx="57" cy="4" r="9" />
        </>
      ),
      behind: (
        <>
          <Head x={34} y={12} s={0.62} r={-8} mood="wild" />
          <Head x={80} y={11} s={0.66} r={8} mood="wild" />
          <path d="M26 1 L33 -14 L42 0 Z" fill="#ffd84a" stroke="#4a1478" strokeWidth="2" strokeLinejoin="round" />
          <path d="M74 -1 L83 -15 L90 1 Z" fill="#7dffd8" stroke="#4a1478" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="57" cy="5" r="8.500" fill="#d9e6ff" stroke="#4a1478" strokeWidth="2.200" />
          <path d="M49 5 H65 M57 -3 V13 M51 -1 Q57 3 63 -1 M51 11 Q57 7 63 11" stroke="#8f9ae0" strokeWidth="1.300" fill="none" />
        </>
      ),
      front: (
        <>
          {[
            [12, 60, '#ff5b8d'],
            [24, 90, '#ffd84a'],
            [50, 90, '#7dffd8'],
            [100, 60, '#ff5b8d'],
            [64, 22, '#ffd84a'],
            [92, 25, '#7dffd8'],
            [20, 26, '#fff'],
          ].map(([x, y, c]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="2.600" fill={c as string} />
          ))}
        </>
      ),
    },
  ),
  loveBus: busArt(
    { id: 'love', body: ['#ffb3cf', '#ff5f93'], dark: '#94204e', band: '#fff', glass: ['#ffffff', '#ffd9e6'], sign: 'LOVE LANE' },
    {
      edge: (
        <>
          <path d={HEART} transform="translate(100 6) rotate(14) scale(1.25)" />
          <path d={HEART} transform="translate(16 8) rotate(-16) scale(1)" />
        </>
      ),
      behind: (
        <>
          {heart(100, 6, 1.25, '#ff3f6e', 14)}
          {heart(16, 8, 1, '#ff7aa0', -16)}
        </>
      ),
      front: (
        <>
          {peek(46, 44, 0.42)}
          {peek(69, 44, 0.42)}
          {heart(57.6, 34, 0.42, '#ff3f6e')}
          {heart(24, 41, 0.62, '#ff5f93')}
          {heart(92, 41, 0.62, '#ff5f93')}
        </>
      ),
    },
  ),
  royalBus: busArt(
    { id: 'royal', body: ['#ffe9a0', '#d99a24'], dark: '#7a4a08', band: '#5b2a9c', glass: ['#ffffff', '#cfe0ff'], sign: 'ROYAL' },
    {
      defs: (g) =>
        lin(g('c'), [
          [0, '#fff2b0'],
          [1, '#e8a52e'],
        ]),
      edge: <path d="M40 16 L36 -6 L48 3 L57 -11 L66 3 L78 -6 L74 16 Z" />,
      behind: (
        <>
          <path d="M40 18 L36 -6 L48 3 L57 -11 L66 3 L78 -6 L74 18 Z" fill="#ffd35c" stroke="#7a4a08" strokeWidth="2.600" strokeLinejoin="round" />
          {[
            [36, -7, '#ff4f7a'],
            [57, -12, '#4a8bff'],
            [78, -7, '#ff4f7a'],
          ].map(([x, y, c]) => (
            <circle key={x} cx={x} cy={y} r="3.600" fill={c as string} stroke="#7a4a08" strokeWidth="1.800" />
          ))}
          <path d="M43 11 H71" stroke="#fff6cf" strokeWidth="2.600" strokeLinecap="round" />
        </>
      ),
      front: (
        <>
          <Head x={57} y={43} s={0.5} />
          <path d="M50 34 L48 27 L53 30 L57 25 L61 30 L66 27 L64 34 Z" fill="#ffd35c" stroke="#7a4a08" strokeWidth="1.600" strokeLinejoin="round" />
          {star(18, 26, 6, '#fff', 'a')}
          {star(101, 63, 6, '#fff', 'b')}
        </>
      ),
    },
  ),
  teaPot: (g) => ({
    defs: (
      <>
        {lin(g('p'), [
          [0, '#ffffff'],
          [0.6, '#eaf2ff'],
          [1, '#b9cdf4'],
        ])}
        {rad(g('r'), [
          [0, '#ff9ab4'],
          [1, '#e0406c'],
        ])}
      </>
    ),
    edge: (
      <>
        <path d={POT} />
        <path d={SPOUT} />
        <path d={EARPOT} />
        <circle cx="60" cy="20" r="7" />
        <path d="M108 26 Q114 16 106 8" fill="none" strokeWidth="16" />
      </>
    ),
    art: (
      <g {...R}>
        <path d="M108 26 Q115 17 107 8" fill="none" stroke="#c4ccea" strokeWidth="4.600" />
        <path d={EARPOT} fill="#7aa4f0" stroke="#24407f" strokeWidth="3" />
        <path d={SPOUT} fill="#7aa4f0" stroke="#24407f" strokeWidth="3" />
        <path d={POT} fill={url(g('p'))} stroke="#24407f" strokeWidth="3.400" />
        <path d="M40 35 Q60 24 80 35 Q60 42 40 35 Z" fill="#7aa4f0" stroke="#24407f" strokeWidth="2.800" />
        <circle cx="60" cy="21" r="6" fill="#ffd35c" stroke="#24407f" strokeWidth="2.600" />
        {[
          [60, 66, 11],
          [38, 74, 7],
          [82, 74, 7],
        ].map(([x, y, r]) => (
          <g key={x}>
            <path d={`M${x - r - 6} ${y + 5} q4 -7 8 0 M${x + r - 2} ${y + 5} q4 -7 8 0`} stroke="#4fae6a" strokeWidth="4" fill="none" />
            <circle cx={x} cy={y} r={r} fill={url(g('r'))} stroke="#9c1f48" strokeWidth="2" />
            <path d={`M${x - r * 0.4} ${y} a${r * 0.42} ${r * 0.42} 0 1 1 ${r * 0.5} ${r * 0.42}`} stroke="#ffe0e8" strokeWidth="2" fill="none" />
          </g>
        ))}
        <path d="M36 48 Q42 41 52 39" stroke="#fff" strokeWidth="4" fill="none" />
      </g>
    ),
  }),
  phoneBox: (g) => ({
    defs: (
      <>
        {lin(
          g('r'),
          [
            [0, '#ff5a52'],
            [1, '#c20f2a'],
          ],
          1,
          0,
        )}
        {lin(g('w'), [
          [0, '#fff8d8'],
          [1, '#ffd47a'],
        ])}
      </>
    ),
    edge: <path d="M28 26 Q28 8 60 6 Q92 8 92 26 L92 116 L28 116 Z" />,
    art: (
      <g {...R}>
        <path d="M28 26 Q28 8 60 6 Q92 8 92 26 L92 116 L28 116 Z" fill={url(g('r'))} stroke="#6d0a1c" strokeWidth="3.400" />
        <rect x="35" y="18" width="50" height="10" rx="2.500" fill="#fffaf0" stroke="#6d0a1c" strokeWidth="2" />
        {word('MEOWPHONE', 60, 26, 7.6, '#1a1426', '#fffaf0')}
        <rect x="36" y="34" width="48" height="66" rx="3" fill={url(g('w'))} stroke="#6d0a1c" strokeWidth="2.400" />
        <Head x={60} y={82} s={0.86} />
        <path d="M36 50.500 H84 M36 67 H84 M36 83.500 H84 M52 34 V100 M68 34 V100" stroke="#d8242f" strokeWidth="2.600" />
        <path d="M84 44 q9 8 2 20 q-7 9 1 17" stroke="#231a30" strokeWidth="2.600" fill="none" />
        <path d="M80 77 q9 -5 13 4 l-3 7 q-6 2 -9 -3 z" fill="#231a30" />
        <path d="M34 106 H86" stroke="#ff9a8a" strokeWidth="3" />
        <path d="M34 26 Q36 13 56 11" stroke="#ffc0b8" strokeWidth="3" fill="none" />
      </g>
    ),
  }),
  bigClock: (g) => ({
    defs: (
      <>
        {lin(
          g('s'),
          [
            [0, '#fff0c4'],
            [0.4, '#e8c282'],
            [1, '#b98a48'],
          ],
          1,
          0,
        )}
        {lin(
          g('r'),
          [
            [0, '#6f7fc4'],
            [1, '#2b3468'],
          ],
          1,
          0,
        )}
      </>
    ),
    edge: <path d="M40 116 L40 38 L34 38 L34 30 L52 14 L60 -2 L68 14 L86 30 L86 38 L80 38 L80 116 Z" />,
    art: (
      <g {...R}>
        <path d="M34 32 L52 15 L60 -2 L68 15 L86 32 Z" fill={url(g('r'))} stroke="#1c2148" strokeWidth="3" />
        <path d="M60 -3 V4" stroke="#ffd35c" strokeWidth="3" />
        <path d="M44 27 L55 17 M50 27 L58 12" stroke="#a9b4ee" strokeWidth="2" opacity="0.8" />
        <path d="M34 31 H86 V39 H80 V116 H40 V39 H34 Z" fill={url(g('s'))} stroke="#6d4a1c" strokeWidth="3" />
        <path d="M34 35 H86" stroke="#ffd35c" strokeWidth="3" />
        <circle cx="60" cy="59" r="17" fill="#fffdf2" stroke="#1c2148" strokeWidth="3.400" />
        <circle cx="60" cy="59" r="13.500" fill="none" stroke="#e8a52e" strokeWidth="1.600" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <path key={i} d={`M${60 + Math.sin(a) * 11.5} ${59 - Math.cos(a) * 11.5} L${60 + Math.sin(a) * 13.6} ${59 - Math.cos(a) * 13.6}`} stroke="#1c2148" strokeWidth="2" />;
        })}
        <path d="M60 59 V49.500 M60 59 L66.500 63.500" stroke="#1c2148" strokeWidth="3.200" />
        <circle cx="60" cy="59" r="2.400" fill="#e8a52e" />
        {[48, 60, 72].map((x) => (
          <path key={x} d={`M${x - 3.6} 108 V90 Q${x - 3.6} 84 ${x} 82 Q${x + 3.6} 84 ${x + 3.6} 90 V108 Z`} fill="#ffd97a" stroke="#6d4a1c" strokeWidth="1.800" />
        ))}
        {word('BONG!', 97, 24, 17, '#ffd84a', '#7a1f3c', 14)}
      </g>
    ),
  }),
  crownPaw: (g) => ({
    defs: (
      <>
        {lin(g('g'), [
          [0, '#fff3b0'],
          [0.5, '#ffcf4a'],
          [1, '#d98a1c'],
        ])}
        {lin(g('v'), [
          [0, '#9a5cf0'],
          [1, '#4a1f96'],
        ])}
      </>
    ),
    edge: <path d="M14 92 L8 38 L34 56 L60 16 L86 56 L112 38 L106 92 Q106 104 60 106 Q14 104 14 92 Z" />,
    art: (
      <g {...R}>
        <path d="M22 80 Q30 40 60 36 Q90 40 98 80 Z" fill={url(g('v'))} />
        <path d="M14 92 L8 38 L34 56 L60 16 L86 56 L112 38 L106 92 Q106 104 60 106 Q14 104 14 92 Z" fill={url(g('g'))} stroke="#7a4a08" strokeWidth="3.600" />
        {[
          [8, 36, 6, '#ff4f7a'],
          [60, 14, 7.5, '#4a8bff'],
          [112, 36, 6, '#ff4f7a'],
        ].map(([x, y, r, c]) => (
          <circle key={x as number} cx={x} cy={y} r={r} fill={c as string} stroke="#7a4a08" strokeWidth="2.600" />
        ))}
        <path d="M17 84 Q60 96 103 84" stroke="#7a4a08" strokeWidth="2.400" fill="none" />
        {[30, 45, 60, 75, 90].map((x, i) => (
          <circle key={x} cx={x} cy={i === 2 ? 98 : i % 2 ? 97 : 95} r="3.800" fill={['#2fd08a', '#fff', '#ff4f7a', '#fff', '#2fd08a'][i]} stroke="#7a4a08" strokeWidth="1.600" />
        ))}
        <g fill="#7a4a08">
          <path d="M60 60 C67 60 74 68 73 75 C72 81 66 81 60 79 C54 81 48 81 47 75 C46 68 53 60 60 60 Z" />
          {[
            [46, 61],
            [54, 52],
            [66, 52],
            [74, 61],
          ].map(([x, y]) => (
            <ellipse key={x} cx={x} cy={y} rx="4" ry="5.200" />
          ))}
        </g>
        <path d="M17 48 L22 80" stroke="#fffbe0" strokeWidth="4" opacity="0.8" />
      </g>
    ),
  }),
  guardCat: (g) => ({
    defs: (
      <>
        {lin(g('t'), [
          [0, '#ff4a4a'],
          [1, '#b80d28'],
        ])}
        {lin(g('h'), [
          [0, '#5a4c78'],
          [1, '#1d1630'],
        ])}
      </>
    ),
    edge: (
      <>
        <path d="M30 60 C20 20 36 -2 60 -2 C84 -2 100 20 90 60 Z" />
        {headEdge(60, 66, 1.2)}
        <path d="M24 118 Q24 88 60 86 Q96 88 96 118 Z" />
      </>
    ),
    art: (
      <g {...R}>
        <path d="M24 118 Q24 88 60 86 Q96 88 96 118 Z" fill={url(g('t'))} stroke="#5a0818" strokeWidth="3" />
        <path d="M60 90 V118" stroke="#fff3dc" strokeWidth="3" />
        {[98, 106, 114].map((y) => (
          <circle key={y} cx="66" cy={y} r="2.600" fill="#ffd35c" stroke="#7a4a08" strokeWidth="1" />
        ))}
        <path d="M26 103 Q31 92 42 89 M94 103 Q89 92 78 89" stroke="#ffd35c" strokeWidth="5" fill="none" />
        <Head x={60} y={68} s={1.2} />
        <path d="M31 58 C20 20 36 -2 60 -2 C84 -2 100 20 89 58 Q75 47 60 47 Q45 47 31 58 Z" fill={url(g('h'))} stroke={INK} strokeWidth="3" />
        <path
          d="M38 40 q3 -8 1 -14 M48 32 q4 -9 1 -18 M60 34 q3 -10 0 -20 M72 32 q3 -9 0 -18 M82 40 q2 -8 -1 -14 M44 48 q3 -5 2 -10 M76 48 q2 -5 1 -10"
          stroke="#8a7ab4"
          strokeWidth="2.600"
          fill="none"
          opacity="0.75"
        />
        <path d="M89 40 Q99 28 94 10" stroke="#ff4a5a" strokeWidth="6" fill="none" />
        <path d="M34 60 Q42 90 60 91 Q78 90 86 60" stroke="#ffd35c" strokeWidth="3" fill="none" strokeDasharray="1 5" />
      </g>
    ),
  }),
  rainyDay: (g) => ({
    defs: lin(g('b'), [
      [0, '#ff6f8f'],
      [1, '#c8102e'],
    ]),
    edge: (
      <>
        <path d={BROLLY} />
        <path d="M60 50 L60 100 Q60 112 71 111 Q80 109 78 99" fill="none" strokeWidth="17" />
        <path d="M22 74 l-4 12 M40 82 l-4 12 M92 76 l-4 12 M104 92 l-4 12 M26 102 l-3 9" fill="none" strokeWidth="16" />
      </>
    ),
    art: (
      <g {...R}>
        <path d="M22 74 l-4 12 M40 82 l-4 12 M92 76 l-4 12 M104 92 l-4 12 M26 102 l-3 9" stroke="#5ab8f4" strokeWidth="5" />
        <path d="M60 50 L60 100 Q60 111 70 110 Q79 108 77 99" fill="none" stroke={INK} strokeWidth="8" />
        <path d="M60 50 L60 100 Q60 111 70 110 Q79 108 77 99" fill="none" stroke="#c98a4a" strokeWidth="4.400" />
        <path d={BROLLY} fill={url(g('b'))} stroke="#5a0818" strokeWidth="3.400" />
        <path d="M42 56 Q33 46 24 56 C26 32 42 12 60 6 C48 18 42 36 42 56 Z M78 56 Q87 46 96 56 C94 32 78 12 60 6 C72 18 78 36 78 56 Z" fill="#fff6ea" opacity="0.95" />
        <path d="M24 56 C26 32 42 12 60 6 C48 18 42 36 42 56 M78 56 C78 36 72 18 60 6 C78 12 94 32 96 56 M60 56 V6" stroke="#5a0818" strokeWidth="2.200" fill="none" />
        <path d="M60 6 V-1" stroke="#ffd35c" strokeWidth="5" />
        <path d="M17 40 Q24 24 38 16" stroke="#ffc4cf" strokeWidth="4" fill="none" />
      </g>
    ),
  }),
  fishAndChips: (g) => ({
    defs: (
      <>
        {lin(g('f'), [
          [0, '#ffd98a'],
          [1, '#d98a2e'],
        ])}
        {lin(g('p'), [
          [0, '#ffffff'],
          [1, '#d4dcec'],
        ])}
      </>
    ),
    edge: (
      <>
        <path d="M14 62 L30 118 L90 118 L106 62 Z" />
        <path d="M20 66 L22 22 L46 16 L60 30 L86 8 L104 26 L102 66 Z" />
      </>
    ),
    art: (
      <g {...R}>
        {[
          [26, 20, -10],
          [38, 12, -4],
          [50, 20, 3],
          [92, 24, 12],
          [82, 34, 6],
        ].map(([x, y, r]) => (
          <rect key={x} x={x - 5} y={y} width="10" height="56" rx="2.500" transform={`rotate(${r} ${x} 60)`} fill="#ffe08a" stroke="#a8681a" strokeWidth="2.400" />
        ))}
        <path d="M46 74 C44 44 62 18 84 12 L94 2 L99 14 L111 17 L102 26 C102 48 84 70 72 78 Z" fill={url(g('f'))} stroke="#8a4a10" strokeWidth="3" />
        <circle cx="66" cy="52" r="3.600" fill={INK} />
        <circle cx="65" cy="50.800" r="1.200" fill="#fff" />
        <path d="M58 64 Q63 67 68 64 M76 34 q6 1 8 6 M84 26 q6 1 8 6 M70 42 q5 1 7 6" stroke="#8a4a10" strokeWidth="2.200" fill="none" />
        <path d="M14 62 L30 118 L90 118 L106 62 Q82 74 60 66 Q38 58 14 62 Z" fill={url(g('p'))} stroke="#4a5478" strokeWidth="3.200" />
        <path d="M24 74 L36 114 M94 74 L84 114" stroke="#aab6d4" strokeWidth="2.200" />
        <path d="M34 82 H52 M35 89 H50 M37 96 H52 M66 84 H86 M66 91 H84 M66 98 H82" stroke="#9aa6c8" strokeWidth="2.200" />
        {word('YUM', 60, 111, 14, '#e0304f', '#ffffff')}
      </g>
    ),
  }),
  cheerio: (g) => ({
    defs: lin(g('t'), [
      [0, '#ffffff'],
      [1, '#ffe3e8'],
    ]),
    edge: <path d="M12 26 Q60 8 108 26 L116 78 Q92 92 74 90 L64 110 L56 91 Q26 92 4 78 Z" />,
    art: (
      <g {...R}>
        <path d="M12 26 Q60 8 108 26 L116 78 Q92 92 74 90 L64 110 L56 91 Q26 92 4 78 Z" fill="#1f49a8" stroke="#0e2358" strokeWidth="3.400" />
        <path d="M13 32 L112 74 M107 32 L8 74" stroke="#fff" strokeWidth="11" />
        <path d="M13 32 L112 74 M107 32 L8 74" stroke="#e0203c" strokeWidth="4.400" />
        <path d="M60 17 V90 M8 54 H112" stroke="#fff" strokeWidth="17" />
        <path d="M60 17 V90 M8 54 H112" stroke="#e0203c" strokeWidth="9.500" />
        <path d="M12 26 Q60 8 108 26 L116 78 Q92 92 74 90 L64 110 L56 91 Q26 92 4 78 Z" fill="none" stroke="#0e2358" strokeWidth="3.400" />
        {word('CHEERIO!', 60, 63, 25, url(g('t')), '#0e2358', -5, { textLength: 98, lengthAdjust: 'spacingAndGlyphs' })}
      </g>
    ),
  }),
  mindTheCat: (g) => ({
    defs: lin(g('y'), [
      [0, '#fff0a0'],
      [1, '#ffc22e'],
    ]),
    edge: <path d={TRI} />,
    art: (
      <g {...R}>
        <path d={TRI} fill="#d8182f" stroke="#6d0a1c" strokeWidth="3" />
        <path d="M60 22 L101 93 H19 Z" fill={url(g('y'))} stroke="#6d0a1c" strokeWidth="2.200" />
        <Head x={60} y={67} s={0.78} mood="wild" />
        {word('MIND THE CAT', 60, 91, 9.4, '#1a1426', '#ffd35c')}
      </g>
    ),
  }),
  potion: (g) => ({
    defs: (
      <>
        {lin(g('l'), [
          [0, '#c4ff8a'],
          [0.5, '#5fe06a'],
          [1, '#12908a'],
        ])}
        {rad(g('g'), [
          [0, '#ffffff'],
          [1, '#c4f0ff'],
        ])}
      </>
    ),
    edge: (
      <>
        <path d={FLASK} />
        <rect x="49" y="-3" width="22" height="13" rx="4" />
      </>
    ),
    art: (
      <g {...R}>
        <rect x="50" y="-3" width="20" height="14" rx="4" fill="#d99a54" stroke="#6d3f14" strokeWidth="2.600" />
        <path d={FLASK} fill={url(g('g'))} stroke="#1d3a5c" strokeWidth="3.600" />
        <path d="M24.500 74 Q42 66 60 74 Q78 82 97 73 C99 82 99 89 96 95 C90 108 76 111.500 60 111.500 C44 111.500 30 108 25.500 95 C23 88 23 81 24.500 74 Z" fill={url(g('l'))} />
        {[
          [42, 90, 6],
          [58, 100, 4],
          [74, 90, 7],
          [66, 84, 3],
          [88, 86, 3.4],
          [50, 80, 3],
        ].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill="#eaffd0" opacity="0.85" />
        ))}
        {star(60, 95, 11, '#fff8c0', 's')}
        <path d="M50 22 H70 M34 66 Q38 54 50 49" stroke="#fff" strokeWidth="4.400" fill="none" />
        <circle cx="86" cy="44" r="5.500" fill="#8af07a" stroke="#1d5c48" strokeWidth="2" />
        <circle cx="96" cy="30" r="3.600" fill="#8af07a" stroke="#1d5c48" strokeWidth="1.800" />
      </g>
    ),
  }),
  spellBook: (g) => ({
    defs: (
      <>
        {lin(g('p'), [
          [0, '#fffbe8'],
          [1, '#f0d9a8'],
        ])}
        {lin(g('c'), [
          [0, '#8a4ad0'],
          [1, '#43207c'],
        ])}
      </>
    ),
    edge: (
      <>
        <path d="M6 26 L6 102 Q34 92 60 104 Q86 92 114 102 L114 26 Z" />
      </>
    ),
    art: (
      <g {...R}>
        <path d="M6 27 L6 102 Q34 92 60 104 Q86 92 114 102 L114 27 Z" fill={url(g('c'))} stroke="#241044" strokeWidth="3.200" />
        <path d={BOOK} fill={url(g('p'))} stroke="#7a5a24" strokeWidth="2.600" />
        <path d="M60 30 V96" stroke="#b8925a" strokeWidth="2.600" />
        <path d="M20 42 Q36 35 50 41 M20 52 Q36 45 50 51 M20 62 Q34 56 44 59" stroke="#8a6ab8" strokeWidth="2.600" fill="none" />
        <path d="M36 68 a10 10 0 1 0 8 15 a8 8 0 1 1 -8 -15 Z" fill="#ffc23c" stroke="#8a5a10" strokeWidth="1.800" />
        {star(84, 56, 15, '#ff7fc0', 'a')}
        {star(98, 76, 7, '#8f6bff', 'b')}
        {star(72, 78, 6, '#3fb6d8', 'c')}
        {[
          [46, 14, 7],
          [80, 10, 9],
          [96, 20, 5],
          [28, 20, 5],
          [62, 6, 6],
        ].map(([x, y, r]) => star(x, y, r, '#ffe27a', `s${x}`))}
      </g>
    ),
  }),
  riverBridge: (g) => ({
    defs: (
      <>
        {lin(g('s'), [
          [0, '#ffc49a'],
          [0.6, '#ff8fb0'],
          [1, '#a87ae8'],
        ])}
        {lin(g('w'), [
          [0, '#6fc4f4'],
          [1, '#2f6fd0'],
        ])}
      </>
    ),
    edge: <circle cx="60" cy="60" r="55" />,
    art: (
      <g {...R}>
        <circle cx="60" cy="60" r="55" fill={url(g('s'))} />
        <circle cx="60" cy="50" r="19" fill="#fff0b8" />
        <clipPath id={g('k')}>
          <circle cx="60" cy="60" r="55" />
        </clipPath>
        <g clipPath={`url(#${g('k')})`}>
          <path d="M0 84 H120 V120 H0 Z" fill={url(g('w'))} />
          <path d="M10 95 h18 M44 101 h22 M82 93 h20 M64 110 h26 M20 109 h16" stroke="#d4f0ff" strokeWidth="3" />
          <path d="M0 66 Q14 74 30 44 M46 44 Q60 66 74 44 M90 44 Q106 74 120 66" stroke="#5fa8e8" strokeWidth="4.600" fill="none" />
          {[30, 74].map((x) => (
            <g key={x} transform={`translate(${x} 92)`}>
              <path d={BRIDGE_T} fill="#f4e0b8" stroke="#6d4a2c" strokeWidth="2.600" />
              <path d="M4 -52 L8 -64 L12 -52 Z" fill="#4a6ab0" stroke="#6d4a2c" strokeWidth="2" />
              <path d="M5.500 -34 h5 v9 h-5 z M5.500 -20 h5 v9 h-5 z" fill="#6d4a2c" />
            </g>
          ))}
          <path d="M0 76 H120" stroke="#4a6ab0" strokeWidth="6" />
          <path d="M44 58 H76" stroke="#4a6ab0" strokeWidth="4" />
          <path d="M52 88 h17 l-4 7 h-10 z" fill="#e0304f" stroke="#5a0818" strokeWidth="1.800" />
          <path d="M60 87 V77 l7 7 z" fill="#fff" stroke="#5a0818" strokeWidth="1.400" />
        </g>
        <circle cx="60" cy="60" r="55" fill="none" stroke="#5a2a78" strokeWidth="3.600" />
      </g>
    ),
  }),
  percy: (g) => ({
    defs: (
      <>
        {lin(g('b'), [
          [0, '#b4c0ea'],
          [1, '#6d7ab4'],
        ])}
        {lin(g('n'), [
          [0, '#8f9ae0'],
          [0.5, '#4fc4a4'],
          [1, '#b07ad8'],
        ])}
      </>
    ),
    edge: (
      <g transform="translate(5 11) scale(0.91)">
        <path d="M42 34 C40 14 56 4 70 8 C82 11 88 22 86 34 C94 44 100 62 94 80 C86 100 58 108 34 98 L6 104 L18 84 C22 60 30 46 42 34 Z" />
        <path d="M84 22 L100 28 L84 33 Z" />
        <path d="M54 100 V114 M70 98 V112" fill="none" strokeWidth="16" />
        <path d="M44 8 L80 -2 L83 6 L48 15 Z M52 6 L49 -10 Q58 -18 70 -14 L73 0 Z" />
      </g>
    ),
    art: (
      <g {...R} transform="translate(5 11) scale(0.91)">
        <path d="M54 98 V113 M48 115 L54 111 L61 115 M70 97 V111 M64 113 L70 109 L77 113" stroke="#ff8a5a" strokeWidth="4.600" fill="none" />
        <path d="M42 34 C40 14 56 4 70 8 C82 11 88 22 86 34 C94 44 100 62 94 80 C86 100 58 108 34 98 L6 104 L18 84 C22 60 30 46 42 34 Z" fill={url(g('b'))} stroke="#2c3468" strokeWidth="3.400" />
        <path d="M43 33 C54 42 74 44 86 33 C91 40 95 48 96 56 C80 66 52 62 37 46 Z" fill={url(g('n'))} opacity="0.9" />
        <path d="M34 60 C48 56 70 64 74 82 C60 92 40 94 24 88 Z" fill="#dfe6fa" stroke="#2c3468" strokeWidth="2.600" />
        <path d="M40 72 q14 -2 24 8 M36 80 q12 -1 20 6" stroke="#5a6494" strokeWidth="3.400" fill="none" />
        <path d="M84 21 L101 28 L84 33 Z" fill="#ffc04a" stroke="#8a4a10" strokeWidth="2.200" />
        <circle cx="70" cy="22" r="7.400" fill="#ff9a3a" stroke="#2c3468" strokeWidth="2" />
        <circle cx="71.500" cy="22" r="4" fill={INK} />
        <circle cx="70" cy="20" r="1.600" fill="#fff" />
        <path d="M44 8 L80 -2 L83 6 L48 15 Z M52 6 L49 -10 Q58 -18 70 -14 L73 0 Z" fill="#231c34" stroke={INK} strokeWidth="2.400" />
        <path d="M52 3 L72 -3" stroke="#c8102e" strokeWidth="4" />
      </g>
    ),
  }),
  goldTicket: (g) => ({
    defs: lin(
      g('g'),
      [
        [0, '#fff6c8'],
        [0.45, '#ffd35c'],
        [0.55, '#f0a92e'],
        [1, '#ffe9a0'],
      ],
      1,
      1,
    ),
    edge: <path d="M8 34 H112 V50 A9 9 0 0 0 112 68 V86 H8 V68 A9 9 0 0 0 8 50 Z" transform="rotate(-10 60 60)" />,
    art: (
      <g {...R} transform="rotate(-10 60 60)">
        <path d="M8 34 H112 V50 A9 9 0 0 0 112 68 V86 H8 V68 A9 9 0 0 0 8 50 Z" fill={url(g('g'))} stroke="#7a4a08" strokeWidth="3.400" />
        <path d="M16 41 H104 V79 H16 Z" fill="none" stroke="#7a4a08" strokeWidth="1.800" strokeDasharray="4 4" />
        {word('LONDON', 60, 60, 20, '#c8102e', '#fff6d8')}
        {word('2027', 60, 77, 16, '#1f49a8', '#fff6d8')}
        {star(24, 60, 7, '#fff', 'a')}
        {star(97, 60, 7, '#fff', 'b')}
      </g>
    ),
  }),
};
