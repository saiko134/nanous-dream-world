/** The clocks of a season: of the pass, and of whatever else goes away with it. */
import { useEffect, useState } from 'react';
import { PASS, PASS_ENDS, passGone, passOver, seasonAt, timeLeft } from '../config/battlepass';
import { seasonNow } from '../config/seasons';
import { useNav } from '../app/nav';

/** The next season has begun while the game was open: it starts again, as soon as nobody is in the middle of something. */
function turnOver() {
  if (seasonAt(seasonNow()) === PASS.id) return;
  const n = useNav.getState();
  if (n.phase === 'hub' && !n.session && !n.overlays.length) location.reload();
}

export interface SeasonClock {
  over: boolean;
  /** over for a while: nothing points to it any more */
  gone: boolean;
  /** "13d 21h" */
  left: string;
  /** the last two days: say it louder */
  soon: boolean;
}

function read(): SeasonClock {
  const ms = PASS_ENDS - seasonNow();
  return { over: passOver(), gone: passGone(), left: timeLeft(ms), soon: ms < 2 * 86400_000 };
}

export interface Countdown {
  /** "13d 21h" */
  left: string;
  /** the last two days */
  soon: boolean;
  over: boolean;
}
/** How long something is still there; null when it stays (no `until`). */
export function useCountdown(until: number | undefined): Countdown | null {
  const [, again] = useState('');
  useEffect(() => {
    if (until === undefined) return;
    let timer = 0;
    const tick = () => {
      clearTimeout(timer);
      const ms = until - seasonNow();
      // renders only when the text really changes
      again(ms > 0 ? timeLeft(ms) : 'over');
      if (ms > 0) timer = window.setTimeout(tick, ms < 3600_000 ? 1000 : 15_000);
    };
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [until]);
  if (until === undefined) return null;
  const ms = until - seasonNow();
  return { left: timeLeft(ms), soon: ms < 2 * 86400_000, over: ms <= 0 };
}

export function useSeason(): SeasonClock {
  const [clock, setClock] = useState(read);
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      turnOver();
      // renders only when the text really changes
      setClock((c) => {
        const n = read();
        return n.left === c.left && n.over === c.over && n.gone === c.gone && n.soon === c.soon ? c : n;
      });
      const ms = PASS_ENDS - seasonNow();
      // (the next season waits until everything is closed: then it should not take long)
      const waiting = seasonAt(seasonNow()) !== PASS.id;
      timer = window.setTimeout(tick, waiting || (ms > 0 && ms < 3600_000) ? 1000 : 15_000);
    };
    tick();
    // back from the background: right at once
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return clock;
}