/** Time left until midnight, when the shop and the missions change. */
import { useEffect, useRef, useState } from 'react';

function msToMidnight() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).getTime() - n.getTime();
}

/** "5h 12m", or with seconds "5h 12m 08s" */
export function useCountdown(seconds = false, running = true): string {
  const [ms, setMs] = useState(msToMidnight);
  useEffect(() => {
    if (!running) return;
    setMs(msToMidnight());
    const t = setInterval(() => setMs(msToMidnight()), seconds ? 1000 : 15_000);
    return () => clearInterval(t);
  }, [seconds, running]);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${h}h ${String(m).padStart(2, '0')}m${seconds ? ` ${String(s).padStart(2, '0')}s` : ''}`;
}

/** Only these few letters are drawn again every second, and only while somebody can see them. */
export function Countdown({ running, onNewDay }: { running: boolean; onNewDay: () => void }) {
  const text = useCountdown(true, running);
  const day = useRef(new Date().getDate());
  useEffect(() => {
    const now = new Date().getDate();
    if (now === day.current) return;
    day.current = now;
    onNewDay();
  }, [text, onNewDay]);
  return <>{text}</>;
}
