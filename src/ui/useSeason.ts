/** The clock of the pass: how long it still runs, and whether it is over. */
import { useEffect, useState } from 'react';
import { PASS_ENDS, passGone, passOver, timeLeft } from '../config/battlepass';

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
  const ms = PASS_ENDS - Date.now();
  return { over: passOver(), gone: passGone(), left: timeLeft(ms), soon: ms < 2 * 86400_000 };
}

export function useSeason(): SeasonClock {
  const [clock, setClock] = useState(read);
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      // renders only when the text really changes
      setClock((c) => {
        const n = read();
        return n.left === c.left && n.over === c.over && n.gone === c.gone && n.soon === c.soon ? c : n;
      });
      const ms = PASS_ENDS - Date.now();
      timer = window.setTimeout(tick, ms > 0 && ms < 3600_000 ? 1000 : 15_000);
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