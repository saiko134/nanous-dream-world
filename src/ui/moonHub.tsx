/** Dudley's moon around the menu: your rank at the top and the row in the results. */
import { useEffect, useState } from 'react';
import { useMenu, useNav } from '../app/nav';
import { MOON_STEPS, RANKS, rankColors, type MoonStep } from '../config/moon';
import { haptic, sfx } from '../core/feedback';
import { moonMark, pct, rankAt, useMoon, useRank, waitingSteps } from '../core/moon';
import { useGame } from '../core/store';
import { burstAt } from './components';
import { DudleyMoon, MoonBar, MoonPct, RankEmblem } from './moon';

/** in the store a list is a new one every time: only the first one that waits matters here */
export const useWaitingStep = (): MoonStep | null => useMenu((s) => waitingSteps(s)[0] ?? null);

export const useMoonOpen = () => {
  const push = useNav((s) => s.push);
  return () => {
    const waits = waitingSteps(useGame.getState()).length > 0;
    sfx(waits ? 'whoosh' : 'open');
    haptic('soft');
    push({ kind: waits ? 'moonrise' : 'moon' });
  };
};

/** Under your name at the top: the rank you carry. */
export function RankLine() {
  const rank = useRank();
  return (
    <span className="rank-line t-stroke-s" style={{ color: rankColors(rank)[0] }}>
      <RankEmblem rank={rank} size={18} />
      {/* (on a narrow phone only the last word fits next to the coins) */}
      <span>
        <i>{RANKS[rank].split(' ')[0]} </i>
        {RANKS[rank].split(' ')[1]}
      </span>
    </span>
  );
}

/** After a level or a run: how much fuller the moon has become. */
export function MoonGainRow({ show, onOpen }: { show: boolean; onOpen: () => void }) {
  const push = useNav((s) => s.push);
  const { full } = useMoon();
  const [from] = useState(moonMark);
  const [on, setOn] = useState(false);
  const up = rankAt(full) > rankAt(from);
  const gain = full - from;
  useEffect(() => {
    if (!show) return;
    const timers = [setTimeout(() => setOn(true), 200)];
    if (up)
      timers.push(
        setTimeout(() => {
          sfx('unlock');
          haptic('success');
          burstAt(document.querySelector('.rs-moon'), 20, 120);
        }, 1050),
      );
    return () => timers.forEach(clearTimeout);
  }, [show, up]);
  const now = on ? full : from;
  const rank = rankAt(now);
  const step = MOON_STEPS[rankAt(full) - 1];
  return (
    <button
      className={`rs-moon ${show ? 'show' : ''} ${up && on ? 'is-up' : ''}`}
      onClick={() => {
        sfx('open');
        push({ kind: up ? 'moonrise' : 'moon' });
        onOpen();
      }}
      aria-label={`Completion ${pct(full, 2)}`}
    >
      <DudleyMoon full={now} size={46} />
      <span className="rm-text">
        <span className="rm-line">
          <b>{up && on ? `${step.title}!` : 'Completion'}</b>
          <MoonPct full={now} digits={2} />
        </span>
        <MoonBar full={now} rank={rank} />
      </span>
      {gain > 0 && <span className={`rm-gain ${on ? 'on' : ''}`}>+{(gain / 100).toFixed(2)}%</span>}
      {gain <= 0 && <i className="rm-go">›</i>}
    </button>
  );
}
