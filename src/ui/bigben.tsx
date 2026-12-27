/** The great clock outside its own screen: the little tower on the main menu, and the cogs of a run on the result screens. */
import { useEffect, useId, useState } from 'react';
import { useNav } from '../app/nav';
import { BEN_GONE, ROMAN, benAt } from '../config/bigben';
import { MOON_ON } from '../config/seasons';
import { factsOf, hourOf, hoursWaiting, isThere, isTicking, readClock, totalOf } from '../core/bigben';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { cogPath } from '../three/cog';
import { burstAt } from './components';
import { CogIcon } from './icons';
import { useCountdown } from './useSeason';

/** Everything the menu wants to know about the clock; it looks again by itself when it begins and when it stops. */
export function useBen() {
  const ben = useGame((s) => s.ben);
  const { starts, ends } = factsOf(ben);
  const begin = useCountdown(benAt(starts))!;
  const end = useCountdown(benAt(ends))!;
  const gone = useCountdown(benAt(BEN_GONE))!;
  const on = MOON_ON && begin.over && !gone.over && isThere(ben);
  const waiting = on ? hoursWaiting(ben) : [];
  const ticking = on && isTicking(ben);
  // when it has stopped it only stays for who still has something to unpack
  return { on: ticking || waiting.length > 0, ticking, waiting, left: end.left, soon: end.soon, read: readClock(ben) };
}

const LEFT = cogPath(15, 104, 14, 9, 0.24);
const RIGHT = cogPath(86, 107, 12, 8, 0.26);
/** a small tower with a cat's face for a clock; `at` is how far the light has come, 0 to 12 */
export function BenArt({ at, className }: { at: number; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const u = (n: string) => `bb${id}${n}`;
  const a = Math.min(0.9999, at / 12) * Math.PI * 2;
  const [x, y] = [50 + Math.sin(a) * 27, 73 - Math.cos(a) * 27];
  const awake = at >= 12;
  const ink = '#33175c';
  return (
    <svg viewBox="0 0 100 128" className={`ben-art ${awake ? 'is-awake' : ''} ${className ?? ''}`} strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <defs>
        <linearGradient id={u('s')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe7ad" />
          <stop offset="1" stopColor="#d99b45" />
        </linearGradient>
        <linearGradient id={u('g')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe88f" />
          <stop offset="1" stopColor="#e2912a" />
        </linearGradient>
        <linearGradient id={u('r')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a5a2ff" />
          <stop offset="1" stopColor="#4a49b4" />
        </linearGradient>
        <radialGradient id={u('n')} cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#8f7ce6" />
          <stop offset="1" stopColor="#40308f" />
        </radialGradient>
        <radialGradient id={u('l')} gradientUnits="userSpaceOnUse" cx="50" cy="73" r="28">
          <stop offset="0" stopColor="#fffdf0" />
          <stop offset="0.65" stopColor="#ffe89a" />
          <stop offset="1" stopColor="#ffb744" />
        </radialGradient>
      </defs>
      <g stroke="#8a4a12" strokeWidth="1.600">
        <path className="ben-cog" d={LEFT} fill={`url(#${u('g')})`} style={{ transformOrigin: '15px 104px' }} />
        <path className="ben-cog is-back" d={RIGHT} fill={`url(#${u('g')})`} style={{ transformOrigin: '86px 107px' }} />
        <circle cx="15" cy="104" r="4.500" fill="#ff8fb8" />
        <circle cx="86" cy="107" r="4" fill="#ff8fb8" />
      </g>
      {/* the roof with its bell */}
      <path d="M50 9V2" stroke="#ffd35c" strokeWidth="2.600" />
      <circle cx="50" cy="3" r="2.600" fill="#ffe59a" />
      <path d="M33 40 50 8l17 32z" fill={`url(#${u('r')})`} stroke="#2a2673" strokeWidth="2" />
      <path d="M42.500 42V33a7.500 7.500 0 0 1 15 0v9z" fill="#ffb84d" stroke="#8a4a12" strokeWidth="1.600" />
      <g className="ben-bell">
        <path d="M45.500 39.500c1.500-1.300 1.500-3 1.700-5a2.900 2.900 0 0 1 5.600 0c.2 2 .2 3.700 1.700 5z" fill="#b8641a" />
      </g>
      {/* two ears */}
      <path d="M17 42c-1.500-13 0-22 4-28 1-1.500 2.700-1.500 4-.2 6 6 11 14 15 26z" fill={`url(#${u('r')})`} stroke="#2a2673" strokeWidth="2" />
      <path d="M22.500 39c-.8-8 0-14 1.700-18.500C28 25.500 31 31 33 38z" fill="#ff9cc4" />
      <path d="M83 42c1.500-13 0-22-4-28-1-1.500-2.700-1.500-4-.2-6 6-11 14-15 26z" fill={`url(#${u('r')})`} stroke="#2a2673" strokeWidth="2" />
      <path d="M77.500 39c.8-8 0-14-1.700-18.500C72 25.500 69 31 67 38z" fill="#ff9cc4" />
      {/* the house of the clock */}
      <rect x="15" y="39" width="70" height="70" rx="6" fill={`url(#${u('s')})`} stroke="#8a4a12" strokeWidth="2" />
      <rect x="20.500" y="44" width="59" height="59" rx="4" fill="#383a9c" stroke="#8a4a12" strokeWidth="1.300" />
      {[[26, 50], [74, 50], [26, 97], [74, 97]].map(([cx, cy]) => (
        <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="2.800" fill="#ffd35c" />
      ))}
      <rect x="11.500" y="36" width="77" height="6" rx="3" fill={`url(#${u('g')})`} stroke="#8a4a12" strokeWidth="1.600" />
      <rect x="11.500" y="106" width="77" height="7" rx="3" fill={`url(#${u('g')})`} stroke="#8a4a12" strokeWidth="1.600" />
      <path d="M8 124v-6a5 5 0 0 1 5-5h74a5 5 0 0 1 5 5v6z" fill={`url(#${u('s')})`} stroke="#8a4a12" strokeWidth="2" />
      {/* its face, with the light on as far as it has come */}
      <circle cx="50" cy="73" r="30.500" fill={`url(#${u('g')})`} stroke="#8a4a12" strokeWidth="1.600" />
      <circle cx="50" cy="73" r="27" fill={`url(#${u('n')})`} />
      {at > 0 && <path d={at >= 12 ? 'M50 46a27 27 0 1 1-.01 0z' : `M50 73V46A27 27 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}z`} fill={`url(#${u('l')})`} />}
      {Array.from({ length: 12 }, (_, i) => {
        const on = at >= (i || 12);
        return <path key={i} d={`M50 ${i % 3 ? 49.500 : 48.500}v${i % 3 ? 3 : 5}`} stroke={on ? '#9a4a10' : '#d9ccff'} strokeWidth={i % 3 ? 1.8 : 2.8} transform={`rotate(${i * 30} 50 73)`} />;
      })}
      <g fill="#ff7fa8" opacity="0.6">
        <ellipse cx="37" cy="78.500" rx="3.600" ry="2.300" />
        <ellipse cx="63" cy="78.500" rx="3.600" ry="2.300" />
      </g>
      {awake ? (
        [41.5, 58.5].map((ex) => (
          <g key={ex}>
            <ellipse cx={ex} cy="70.500" rx="4.800" ry="5.600" fill="#ffb22e" stroke={ink} strokeWidth="1.600" />
            <ellipse cx={ex} cy="70.700" rx="2.300" ry="4.200" fill={ink} />
            <circle cx={ex + 1.4} cy="68.600" r="1.400" fill="#fff" />
          </g>
        ))
      ) : (
        <g fill="none">
          <path d="M37 70q4.500 5 9 0M54 70q4.500 5 9 0" stroke="#fff" strokeWidth="4.600" opacity="0.6" />
          <path d="M37 70q4.500 5 9 0M54 70q4.500 5 9 0" stroke={ink} strokeWidth="2.600" />
        </g>
      )}
      <path d="M45.500 80.500q2.500 3 4.500 0 2 3 4.500 0" fill="none" stroke={ink} strokeWidth="2" />
      <circle cx="50" cy="77.500" r="2" fill="#ff6fa3" />
      {/* the hand, with a paw at the end */}
      {at > 0 && !awake && (
        <g transform={`rotate(${at * 30} 50 73)`} fill={ink}>
          <circle cx="50" cy="51" r="3.200" />
          <circle cx="46.700" cy="48.500" r="1.300" />
          <circle cx="50" cy="47" r="1.300" />
          <circle cx="53.300" cy="48.500" r="1.300" />
          <path d="M50 53v8" stroke={ink} strokeWidth="1.800" />
        </g>
      )}
      <path d="M29 62q5-10 16-13" fill="none" stroke="#fff" strokeWidth="2.400" opacity="0.55" />
    </svg>
  );
}

/** On the front page, just as far from Dudley as the wheel is on the other side. */
export function BenButton() {
  const push = useNav((s) => s.push);
  const { on, waiting, left, soon, read } = useBen();
  if (!on) return null;
  const open = waiting.length > 0;
  const at = read.hour + (read.hour >= 12 ? 0 : read.part);
  return (
    <button
      className={`ben-btn ${open ? 'is-open' : soon ? 'is-soon' : ''}`}
      onClick={() => {
        sfx('open');
        sfx('benStrike', { gain: 0.45, delay: 0.06 });
        haptic('medium');
        push({ kind: 'clock' });
      }}
      aria-label={open ? `Big Ben: ${waiting.length === 1 ? 'a present waits' : `${waiting.length} presents wait`}` : `Wake Big Ben, ${left} left`}
    >
      <i aria-hidden />
      <BenArt at={at} />
      {read.hour < 12 && (
        <span className="ben-zz" aria-hidden>
          <b>z</b>
          <b>z</b>
        </span>
      )}
      {waiting.length > 1 && <em>{waiting.length}</em>}
      <small>{open ? 'OPEN' : left.split(' ')[0] === '0h' ? left.split(' ')[1] : left.split(' ')[0]}</small>
    </button>
  );
}

/** What this run did for the clock. */
export function CogGainRow({ cogs = 0, show, onOpen }: { cogs?: number; show: boolean; onOpen: () => void }) {
  const push = useNav((s) => s.push);
  const ben = useGame((s) => s.ben);
  const read = readClock(ben);
  // did it strike because of this?
  const [before] = useState(() => hourOf(totalOf(ben) - cogs, factsOf(ben).goal));
  const struck = read.hour > before;
  useEffect(() => {
    if (!show || !cogs) return;
    const timers = [setTimeout(() => sfx('cogTurn', { gain: 0.8 }), 500)];
    if (struck)
      timers.push(
        setTimeout(() => {
          sfx('benStrike');
          haptic('success');
          burstAt(document.querySelector('.rs-cog'), 16, 90);
        }, 1300),
      );
    return () => timers.forEach(clearTimeout);
  }, [show, cogs, struck]);
  if (!cogs) return null;
  return (
    <button
      className={`rs-cog ${show ? 'show' : ''} ${struck ? 'is-up' : ''}`}
      onClick={() => {
        sfx('open');
        push({ kind: 'clock' });
        onOpen();
      }}
      aria-label={`${cogs} ${cogs === 1 ? 'cog' : 'cogs'} for Big Ben`}
    >
      <CogIcon />
      <b>+{cogs}</b>
      <span>{struck ? `Big Ben strikes ${ROMAN[read.hour - 1]}!` : read.next ? `${read.left.toLocaleString('en-US')} until Big Ben strikes ${ROMAN[read.next.hour - 1]}` : 'for Big Ben'}</span>
      {struck ? <em>OPEN</em> : <i>›</i>}
    </button>
  );
}
