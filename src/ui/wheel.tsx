/** The Dream Wheel, painted: its slices, the little lights around it, and the small one on the front page. */
import { useId } from 'react';
import { useNav } from '../app/nav';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { SLICES, canTurn, isGolden, sliceAt } from '../core/wheel';
import { formatNumber } from '../core/util';
import { useCountdown } from './useCountdown';

const TAU = Math.PI * 2;
const at = (deg: number, r: number) => [r * Math.sin((deg / 360) * TAU), -r * Math.cos((deg / 360) * TAU)] as const;
const wedge = (from: number, to: number, r: number) => {
  const [x1, y1] = at(from, r);
  const [x2, y2] = at(to, r);
  return `M0 0L${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z`;
};
export const PEGS = 30;

const Coin = ({ s = 1 }: { s?: number }) => (
  <g transform={`scale(${s})`}>
    <circle r="9" fill="#ffd257" stroke="#8a4a12" strokeWidth="1.8" />
    <circle r="6.300" fill="#ffe594" />
    <path d="M1.800-4.400a4.700 4.700 0 1 0 2.900 6.500 4 4 0 0 1-2.900-6.500z" fill="#c97e1c" />
  </g>
);
function SliceIcon({ kind, n }: { kind: string; n: number }) {
  if (kind === 'coins')
    return (
      <g>
        {n > 100 && (
          <g transform="translate(-6.500 2.500)">
            <Coin s={0.82} />
          </g>
        )}
        {n > 200 && (
          <g transform="translate(7 2.500)">
            <Coin s={0.82} />
          </g>
        )}
        <Coin />
      </g>
    );
  if (kind === 'jackpot')
    return (
      <path d="M0-9l2.500 5.700 6.200.600-4.700 4.100 1.400 6.100L0 4.300l-5.400 3.200L-4 1.400l-4.700-4.100 6.200-.600z" fill="#fff" stroke="#a45a10" strokeWidth="1.800" strokeLinejoin="round" />
    );
  if (kind === 'piece')
    return <path d="M-8-7h5.200c-.900-3.700 5.900-3.700 5 0H8v5.200c3.500-.900 3.500 5.600 0 4.800V8.500H-8z" fill="#fff" stroke="#1d5c48" strokeWidth="1.900" strokeLinejoin="round" />;
  if (kind === 'cake')
    return (
      <g stroke="#7a3512" strokeWidth="1.700" strokeLinejoin="round">
        <path d="M-9 1h18v7.500H-9z" fill="#fff0dc" />
        <path d="M-9 2.500V-1.500c0-3 18-3 18 0v4c-2 2.300-3.500 2.300-5 0-2 2.300-4 2.300-5.500 0C-3.500 4.800-6 4.800-9 2.500z" fill="#ff9fc4" />
        <path d="M0-4v-5" stroke="#5f3fd0" strokeWidth="2.200" />
        <circle cy="-10.500" r="1.900" fill="#ffd257" stroke="none" />
      </g>
    );
  return (
    <g stroke="#7a1a48" strokeWidth="1.700" strokeLinejoin="round">
      <path d="M-10.500 0C-7-6.500 3-6.500 6 0 3 6.500-7 6.500-10.500 0z" fill="#fff" />
      <path d="M5 0l6-5.200C10-1.500 10 1.500 11 5.200z" fill="#fff" />
      <circle cx="-5.500" cy="-1.200" r="1.300" fill="#7a1a48" stroke="none" />
    </g>
  );
}

export function WheelArt({ golden, won }: { golden: boolean; won?: number | null }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="-116 -116 232 232" className="wh-art" aria-hidden>
      <defs>
        {SLICES.map((s, i) => (
          <radialGradient key={i} id={`${id}s${i}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100">
            <stop offset="0.200" stopColor={s.color[0]} />
            <stop offset="1" stopColor={s.color[1]} />
          </radialGradient>
        ))}
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={golden ? '#fff1b8' : '#8a6bff'} />
          <stop offset="1" stopColor={golden ? '#d98a1e' : '#3b2290'} />
        </linearGradient>
      </defs>
      <circle r="114" fill="#24104f" />
      <circle r="111.500" fill={`url(#${id}r)`} />
      <circle r="101" fill="#24104f" />
      {SLICES.map((s, i) => {
        const [from, to] = sliceAt(i);
        return (
          <g key={i} className={won === undefined || won === null ? '' : won === i ? 'is-won' : 'is-out'}>
            <path d={wedge(from, to, 98.5)} fill={`url(#${id}s${i})`} stroke="#fff6e8" strokeWidth="1.600" strokeLinejoin="round" />
            <path d={wedge(from + 0.8, to - 0.8, 97)} fill="none" stroke="rgba(255,255,255,0.280)" strokeWidth="1.200" />
          </g>
        );
      })}
      {/* the words lie on top of all slices */}
      {SLICES.map((s, i) => {
        const [from, to] = sliceAt(i);
        const mid = (from + to) / 2;
        const thin = s.chance < 6;
        return (
          <g key={i} className={won === undefined || won === null || won === i ? '' : 'is-out'}>
            <g transform={`rotate(${mid}) translate(0 ${thin ? -84 : -78})`}>
              <SliceIcon kind={s.kind} n={s.n} />
            </g>
            <g transform={`rotate(${mid})`}>
              <text className="wh-num" transform={thin ? 'translate(-3.600 -70) rotate(90)' : 'translate(0 -54)'} textAnchor={thin ? 'start' : 'middle'} fontSize={thin ? 11.5 : 13}>
                {s.kind === 'coins' || s.kind === 'jackpot' ? formatNumber(s.n * (golden ? 2 : 1)) : s.kind === 'piece' ? (golden ? '×2' : 'piece') : `×${s.n * (golden ? 2 : 1)}`}
              </text>
            </g>
          </g>
        );
      })}
      {Array.from({ length: PEGS }, (_, i) => {
        const [x, y] = at((i / PEGS) * 360, 106.2);
        return <circle key={i} className={`wh-bulb b${i % 3}`} cx={x} cy={y} r="3.300" />;
      })}
      <circle r="26" fill="#24104f" />
      <circle r="23.500" fill={golden ? '#ffd86b' : '#ff7fb4'} />
      <circle r="20.500" fill="#fff6ea" />
      {/* Duddley in the middle */}
      <path d="M-13.500 3.500L-12.500-13l7.700 5c3-1 6.600-1 9.600 0l7.700-5 1 16.500C13.500 11 7.500 15 0 15S-13.500 11-13.500 3.500z" fill="#2a2140" />
      <ellipse cx="-5.500" cy="2.500" rx="3.300" ry="3.900" fill="#ffc94a" />
      <ellipse cx="5.500" cy="2.500" rx="3.300" ry="3.900" fill="#ffc94a" />
      <ellipse cx="-5" cy="2.700" rx="1.500" ry="2.900" fill="#1a1230" />
      <ellipse cx="5" cy="2.700" rx="1.500" ry="2.900" fill="#1a1230" />
      <circle cx="-4.400" cy="1.300" r="0.900" fill="#fff" />
      <circle cx="5.600" cy="1.300" r="0.900" fill="#fff" />
      <path d="M-1.500 7.600h3L0 9.200z" fill="#ff8fb4" />
    </svg>
  );
}

/** On the front page: it keeps turning until you have had your turn. */
export function WheelButton() {
  const push = useNav((s) => s.push);
  const wheel = useGame((s) => s.wheel);
  const left = useCountdown(false, true);
  const free = canTurn(wheel);
  return (
    <button
      className={`wheel-btn ${free ? 'is-free' : ''}`}
      onClick={() => {
        sfx('open');
        haptic('light');
        push({ kind: 'wheel' });
      }}
      aria-label={free ? 'Dream Wheel: your free turn is waiting' : `Dream Wheel: the next turn in ${left}`}
    >
      <span>
        <WheelArt golden={isGolden(wheel.turns)} />
      </span>
      <i />
      <small>{free ? 'FREE' : left.split(' ')[0] === '0h' ? left.split(' ')[1] : left.split(' ')[0]}</small>
    </button>
  );
}
