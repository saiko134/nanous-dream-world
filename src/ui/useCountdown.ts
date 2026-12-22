/** Time left until midnight, when the shop and the missions change. */
import { useEffect, useState } from 'react';

function msToMidnight() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).getTime() - n.getTime();
}

/** "5h 12m", or with seconds "5h 12m 08s" */
export function useCountdown(seconds = false): string {
  const [ms, setMs] = useState(msToMidnight);
  useEffect(() => {
    const t = setInterval(() => setMs(msToMidnight()), seconds ? 1000 : 15_000);
    return () => clearInterval(t);
  }, [seconds]);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${h}h ${String(m).padStart(2, '0')}m${seconds ? ` ${String(s).padStart(2, '0')}s` : ''}`;
}
