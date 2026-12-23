/** Animated mini preview for the Dream Rooms game card. */
import { useEffect, useState } from 'react';
import { useThumbnail } from '../registry';
import { useGame, nextLevelIndex } from '../../core/store';
import { getImage } from '../../core/imageCache';
import { PICS } from '../../core/pics';
import { levelCount } from '../../config/games';

/** a few small things of this level hop out of the box (ready-made pictures) */
const pops = (level: number) => ((PICS.cards.dreamrooms as readonly (readonly string[])[])[level] ?? []).map((k) => getImage(`item|${k}|`)).filter((u) => !!u);

export function RoomPreview() {
  const level = useGame((s) => Math.min(levelCount('dreamrooms') - 1, nextLevelIndex(s, 'dreamrooms')));
  const [ready, setReady] = useState(false);
  // let the hub paint first
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 350);
    return () => clearTimeout(t);
  }, []);
  const url = useThumbnail('dreamrooms', level, ready);
  return (
    <div className="room-preview">
      {url && <img className="rp-room" src={url} alt="" draggable={false} />}
      <div className="rp-box">
        <svg viewBox="0 0 48 48" aria-hidden>
          <path d="M6 17l18-8 18 8v19l-18 8-18-8z" fill="#d9a86c" stroke="#7a5532" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M6 17l18 8 18-8M24 25v19" fill="none" stroke="#7a5532" strokeWidth="2" strokeLinejoin="round" />
          <path d="M6 17l-3-7 18-6 3 5M42 17l3-7-18-6-3 5" fill="#e9bf86" stroke="#7a5532" strokeWidth="2" strokeLinejoin="round" />
          <path d="M30 32c2-3 6-2 5 1-1 2-5 4-5 4s-4-2-5-4c-1-3 3-4 5-1z" fill="#f07aa5" />
        </svg>
        {ready && pops(level).map((src, i) => <img key={src} className="rp-item" style={{ animationDelay: `${i * 1.4}s` }} src={src} alt="" draggable={false} onError={(e) => e.currentTarget.remove()} />)}
      </div>
    </div>
  );
}
