/**
 * Dev level tool (#/dev/rooms): every Dream Rooms level rendered finished,
 * with its object count, boxes, par time and validation issues.
 * `?w=N` shows one world, `?from=A&to=B` a range of levels, `big` larger shots.
 * Not reachable from the game UI.
 */
import { useEffect, useMemo, useState } from 'react';
import { ROOM_COUNT, roomDef, roomLevel, roomName, roomWorld } from '../games/dreamrooms/levels';
import { isPlace } from '../games/dreamrooms/places';

import { roomThumb } from '../games/dreamrooms/thumbs';
import { validateRoom } from '../games/dreamrooms/validate';
import { PER_WORLD } from '../config/games';

export function DevRooms() {
  const [shots, setShots] = useState<Record<number, string>>({});
  const hash = location.hash;
  const big = hash.includes('big');
  const num = (k: string) => {
    const m = new RegExp(`[?&]${k}=(\\d+)`).exec(hash);
    return m ? Number(m[1]) : null;
  };
  const w = num('w');
  const from = w !== null ? w * PER_WORLD : (num('from') ?? 0);
  const to = w !== null ? Math.min(ROOM_COUNT, (w + 1) * PER_WORLD) : Math.min(ROOM_COUNT, num('to') ?? ROOM_COUNT);
  const only = /[?&]only=([\d,]+)/.exec(hash)?.[1];
  const list = useMemo(
    () =>
      (only === undefined && hash.includes('places')
        ? Array.from({ length: ROOM_COUNT }, (_, k) => k).filter((k) => isPlace(roomName(k))).slice(from, to)
        : only
          ? only.split(',').map((n) => Number(n) - 1)
          : Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k)
      ).filter((i) => {
        try {
          return !!roomLevel(i);
        } catch (e) {
          console.warn(String(e));
          return false;
        }
      }),
    [from, to, only],
  );

  useEffect(() => {
    let alive = true;
    let i = 0;
    const next = () => {
      if (!alive) return;
      if (i >= list.length) {
        document.body.dataset.sheet = 'done';
        return;
      }
      const idx = list[i++];
      const url = roomThumb(idx, big ? 900 : 520, big ? 760 : 440);
      setShots((s) => ({ ...s, [idx]: url }));
      setTimeout(next, 30);
    };
    setTimeout(next, 100);
    return () => {
      alive = false;
    };
  }, [big, list]);

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'auto', background: hash.includes('plain') ? '#e9dff5' : '#2b2140', color: hash.includes('plain') ? '#322' : '#fff', font: '14px system-ui', padding: hash.includes('plain') ? 2 : 12, zIndex: 100 }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${big ? 440 : 260}px, 1fr))`, gap: 10 }}>
        {list.map((idx) => {
          const def = roomDef(idx);
          const r = roomLevel(idx);
          const issues = validateRoom(def, roomWorld(idx));
          return (
            <div key={idx} data-room={idx} data-errors={issues.filter((x) => x.severity === 'error').length} style={{ background: '#3a2d57', borderRadius: 10, padding: 8 }}>
              <div style={{ fontWeight: 700 }}>
                {idx + 1}. {def.name} <span style={{ opacity: 0.6 }}>W{roomWorld(idx) + 1}</span>
              </div>
              <div style={{ opacity: 0.8 }}>
                {def.size.join('×')} · {r.slots.length} objects · {r.boxes.length} boxes ({r.boxes.join('/')}) · streak {r.streak}
              </div>
              {shots[idx] ? <img src={shots[idx]} style={{ width: '100%', display: 'block', marginTop: 6 }} /> : <div style={{ height: 160 }}>rendering…</div>}
              {issues.map((x, k) => (
                <div key={k} style={{ color: x.severity === 'error' ? '#ff8a8a' : '#ffd27a' }}>
                  {x.severity}: {x.msg}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
