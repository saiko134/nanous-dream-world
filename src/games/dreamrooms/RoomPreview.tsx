/** Animated mini preview for the Dream Rooms game card. */
import { useEffect, useMemo, useState } from 'react';
import { useThumbnail } from '../registry';
import { useGame, nextLevelIndex } from '../../core/store';
import { useItemThumb } from './itemThumbs';
import { ROOM_COUNT, roomDef } from './levels';

function Pop({ kind, v, i }: { kind: string; v?: number | string; i: number }) {
  const url = useItemThumb(kind, v);
  if (!url) return null;
  return <img className="rp-item" style={{ animationDelay: `${i * 1.4}s` }} src={url} alt="" draggable={false} />;
}

export function RoomPreview() {
  const level = useGame((s) => Math.min(ROOM_COUNT - 1, nextLevelIndex(s, 'dreamrooms')));
  const [ready, setReady] = useState(false);
  // let the hub paint first; the room snapshot is generated a moment later
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 350);
    return () => clearTimeout(t);
  }, []);
  const url = useThumbnail('dreamrooms', level, ready);
  const items = useMemo(() => {
    const def = roomDef(level);
    const small = def.items.filter((p) => !p.wall && p.on).slice(0, 3);
    return small.length ? small : def.items.slice(0, 3);
  }, [level]);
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
        {ready && items.map((p, i) => <Pop key={i} kind={p.k} v={p.c} i={i} />)}
      </div>
    </div>
  );
}
