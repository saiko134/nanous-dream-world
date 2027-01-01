/** What the new games show over the picture: the goal, how far you are, and a cheer. */
import { useEffect, type ReactNode } from 'react';
import { create } from 'zustand';

export interface Arcade {
  /** before you start: what you do, and the one thing your finger does */
  ready: { title: string; text: string; how: 'tap' | 'drag' | 'pick' | 'hold' } | null;
  /** the road: how far (0 to 1) and where the lamps are */
  road: { k: number; marks: { k: number; on: boolean }[] } | null;
  stars: boolean[];
  score: number | null;
  /** lost things and what you have of them */
  slots: { pic: ReactNode; on: boolean; who?: string }[];
  /** the button that puts the last thing back */
  undo: (() => void) | null;
  teach: string | null;
  cheer: { n: number; text: string; x: number; y: number; big?: boolean }[];
  result: { stars: number; of: number; text: string } | null;
}
const none: Arcade = { ready: null, road: null, stars: [], score: null, slots: [], undo: null, teach: null, cheer: [], result: null };
export const useArcade = create<Arcade>()(() => none);
export const arc = (x: Partial<Arcade>) => useArcade.setState(x);
export const clearArcade = () => useArcade.setState(none);
let n = 0;
/** a word that jumps up somewhere on the screen (0 to 1) */
export function cheer(text: string, x = 0.5, y = 0.34, big = false) {
  // a long word never falls off the side
  const half = Math.min(0.5, 0.05 + text.length * (big ? 0.0275 : 0.0165));
  const it = { n: ++n, text, x: Math.min(1 - half, Math.max(half, x)), y, big };
  useArcade.setState((s) => ({ cheer: [...s.cheer.slice(-3), it] }));
  setTimeout(() => useArcade.setState((s) => ({ cheer: s.cheer.filter((c) => c !== it) })), 1100);
}

export const Star = ({ on, size = 26 }: { on?: boolean; size?: number }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} className={`ar-star ${on ? 'is-on' : ''}`} aria-hidden>
    <path d="M20 3.500 25 14l11.500 1.400-8.500 7.900 2.300 11.400L20 29l-10.300 5.700L12 23.300 3.500 15.400 15 14z" fill={on ? '#ffc93c' : 'rgba(20,12,56,.62)'} stroke={on ? '#fff6d2' : 'rgba(255,240,210,.6)'} strokeWidth="2.400" strokeLinejoin="round" />
    {on && <path d="M13 16.500l5-1 2.500-5.500" fill="none" stroke="#fff3c0" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />}
  </svg>
);
export const Finger = ({ how }: { how: 'tap' | 'drag' | 'pick' | 'hold' }) => (
  <span className={`ar-finger is-${how}`} aria-hidden>
    <i />
    <svg viewBox="0 0 60 70" width="74" height="86">
      <path d="M22 34V12a6.500 6.500 0 0 1 13 0v18l12 3.500c5 1.500 7.500 5 7 10l-1.500 12C51 62 47 66 40 66H29c-4.500 0-7.500-2-10-5.500L7.500 45c-2.500-4 1.500-8.500 6-6.500z" fill="#fffaf0" stroke="#3a2560" strokeWidth="3.400" strokeLinejoin="round" />
    </svg>
  </span>
);

export function ArcadeLayer() {
  const s = useArcade();
  useEffect(() => clearArcade, []);
  return (
    <div className="ar">
      <div className="ar-top">
        {s.road && (
          <div className="ar-road">
            <i style={{ width: `${s.road.k * 100}%` }} />
            {s.road.marks.map((m, i) => (
              <b key={i} className={m.on ? 'is-on' : ''} style={{ left: `${m.k * 100}%` }} />
            ))}
            <em style={{ left: `${s.road.k * 100}%` }}>
              <svg viewBox="0 0 40 40" width="30" height="30">
                <path d="M8 7l8 6q4-1 8 0l8-6q2 8 1 14c0 9-6 14-13 14S7 30 7 21Q6 15 8 7z" fill="#1b1526" stroke="#fff6e0" strokeWidth="2.600" strokeLinejoin="round" />
                <ellipse cx="14.500" cy="21" rx="3.600" ry="4.200" fill="#ffc845" />
                <ellipse cx="25.500" cy="21" rx="3.600" ry="4.200" fill="#ffc845" />
              </svg>
            </em>
          </div>
        )}
        {s.slots.length > 0 && (
          <div className={`ar-slots ${s.slots.length > 6 ? 'is-many' : ''}`}>
            {s.slots.map((q, i) => (
              <span key={i} className={q.on ? 'is-on' : ''}>
                {q.pic}
                {q.who && <small>{q.who}</small>}
              </span>
            ))}
          </div>
        )}
        {(s.score !== null || s.stars.length > 0) && (
          <div className="ar-row">
            {s.stars.map((on, i) => (
              <Star key={i} on={on} size={30} />
            ))}
            {s.score !== null && (
              <span className="ar-score" key={s.score}>
                <i />
                {s.score}
              </span>
            )}
          </div>
        )}
      </div>
      {s.undo && !s.ready && (
        <button className="ar-undo" onPointerDown={(e) => e.stopPropagation()} onClick={s.undo}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 5 4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-3" />
          </svg>
          Terug
        </button>
      )}
      {s.teach && (
        <div className="ar-teach" key={s.teach}>
          <Finger how="tap" />
          <b>{s.teach}</b>
        </div>
      )}
      {s.cheer.map((c) => (
        <b key={c.n} className={`ar-cheer ${c.big ? 'is-big' : ''}`} style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}>
          {c.text}
        </b>
      ))}
      {s.ready && (
        <div className="ar-ready">
          <h2>{s.ready.title}</h2>
          <p>{s.ready.text}</p>
          <Finger how={s.ready.how} />
          <span>{s.ready.how === 'drag' ? 'Sleep om te beginnen' : 'Tik om te beginnen'}</span>
        </div>
      )}
      {s.result && (
        <div className="ar-result">
          <div>
            {Array.from({ length: s.result.of }, (_, i) => (
              <span key={i} style={{ animationDelay: `${0.15 + i * 0.28}s` }}>
                <Star on={i < s.result!.stars} size={i === 1 && s.result!.of === 3 ? 92 : 72} />
              </span>
            ))}
          </div>
          <b>{s.result.text}</b>
        </div>
      )}
    </div>
  );
}
