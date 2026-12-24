/**
 * Dev sheet (#/dev/fridge): all groceries, or with `?from=A&to=B` finished
 * fridges with their numbers. Not reachable from the game UI.
 */
import { useEffect, useState } from 'react';
import { ALL_GOODS, fridgeThumb, goodThumb } from '../games/fridgedreams/thumbs';
import { GOODS } from '../games/fridgedreams/goods';
import { fridgeLevel } from '../games/fridgedreams/levels';
import { levelName } from '../config/games';

export function DevFridge() {
  const hash = location.hash;
  const num = (k: string) => {
    const m = new RegExp(`[?&]${k}=(\\d+)`).exec(hash);
    return m ? Number(m[1]) : null;
  };
  const from = num('from');
  const to = num('to') ?? (from ?? 0) + 8;
  const [shots, setShots] = useState<Record<string, string>>({});
  const list = from === null ? ALL_GOODS.slice(num('skip') ?? 0, (num('skip') ?? 0) + (num('take') ?? 999)).map(String) : Array.from({ length: to - from }, (_, k) => String(from + k));
  useEffect(() => {
    let alive = true;
    let i = 0;
    const next = () => {
      if (!alive) return;
      if (i >= list.length) {
        document.body.dataset.sheet = 'done';
        return;
      }
      const id = list[i++];
      const v = num('v') ?? 0;
      const url = from === null ? goodThumb(id as (typeof ALL_GOODS)[number], v, 240) : fridgeThumb(Number(id), 460, 440);
      setShots((s) => ({ ...s, [id]: url }));
      setTimeout(next, 4);
    };
    delete document.body.dataset.sheet;
    setTimeout(next, 60);
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash]);
  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'auto', background: '#8f9fd0', color: '#fff', font: '12px system-ui', padding: 8, zIndex: 100 }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${from === null ? 112 : 230}px, 1fr))`, gap: 6 }}>
        {list.map((id) => (
          <div key={id} style={{ background: '#a9b7e2', borderRadius: 8, padding: 4, textAlign: 'center' }}>
            {shots[id] && <img src={shots[id]} style={{ width: '100%', display: 'block' }} alt="" />}
            {from === null
              ? GOODS[id as (typeof ALL_GOODS)[number]].name
              : `${Number(id) + 1} ${levelName('fridgedreams', Number(id))} · ${fridgeLevel(Number(id)).things.length} things · ${fridgeLevel(Number(id)).baskets} baskets · ${fridgeLevel(Number(id)).spare} spare`}
          </div>
        ))}
      </div>
    </div>
  );
}
