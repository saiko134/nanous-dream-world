/**
 * Dev level tool (#/dev/jewels): every Jewel Dreams picture finished, with
 * its size, colours, loose jewels and storage. Not reachable from the game UI.
 * `#/dev/jewels?w=2` shows one world only, `big` renders larger pictures.
 */
import { useEffect, useState } from 'react';
import { jewelLevel } from '../games/jeweldreams/levels';
import { artThumb } from '../games/jeweldreams/thumbs';
import { PER_WORLD, WORLD_COUNT } from '../config/games';

export function DevJewels() {
  const [shots, setShots] = useState<Record<number, string>>({});
  const big = location.hash.includes('big');
  const only = /[?&]w=(\d)/.exec(location.hash);
  const worlds = only ? [Number(only[1])] : Array.from({ length: WORLD_COUNT }, (_, i) => i);
  const indices = worlds.flatMap((w) => Array.from({ length: PER_WORLD }, (_, k) => w * PER_WORLD + k));
  useEffect(() => {
    let alive = true;
    let i = 0;
    const next = () => {
      if (!alive || i >= indices.length) return;
      const idx = indices[i++];
      setShots((s) => ({ ...s, [idx]: artThumb(idx, big ? 640 : 300) }));
      setTimeout(next, 10);
    };
    setTimeout(next, 50);
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [big]);

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'auto', background: '#2b2140', color: '#fff', font: '14px system-ui', padding: 12, zIndex: 100 }}>
      {worlds.map((w) => (
        <div key={w}>
          <h2 style={{ margin: '14px 0 6px' }}>World {w + 1}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${big ? 320 : 170}px, 1fr))`, gap: 10 }}>
            {Array.from({ length: PER_WORLD }, (_, k) => {
              const idx = w * PER_WORLD + k;
              const l = jewelLevel(idx);
              return (
                <div key={idx} data-pic={idx} style={{ background: '#3a2d57', borderRadius: 10, padding: 8 }}>
                  <div style={{ fontWeight: 700 }}>
                    {idx + 1}. {l.picture.name}
                  </div>
                  <div style={{ opacity: 0.8, fontSize: 12 }}>
                    {l.picture.w}×{l.picture.h} · {l.picture.palette.length} col · {l.board.cells.length} jewels · {l.loose} loose in {l.patches} patches · {l.storage.base}+{l.storage.bonus}×{l.storage.bonuses} slots · par {l.par}
                    {l.master ? ' · MASTER' : ''}
                  </div>
                  {shots[idx] ? <img src={shots[idx]} style={{ width: '100%', display: 'block', marginTop: 6, borderRadius: 6 }} /> : <div style={{ height: 150 }}>rendering…</div>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
