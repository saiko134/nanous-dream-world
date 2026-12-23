/**
 * Dev item tool (#/dev/items): every kind of thing in Dream Rooms on one sheet.
 * `?set=outdoor|indoor`, `from=A&to=B` a range, `q=tree` kinds with that text,
 * `all` every colour. A red size means the model is larger than it says.
 * Not reachable from the game UI.
 */
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { INDOOR, ITEMS, ItemFactory, OUTDOOR } from '../games/dreamrooms/items';
import { itemThumb } from '../games/dreamrooms/itemThumbs';

const factory = new ItemFactory({ color: '#fff', art: () => new THREE.Texture() });

export function DevItems() {
  const [shots, setShots] = useState<Record<string, string>>({});
  const hash = location.hash;
  const get = (k: string) => new RegExp(`[?&]${k}=([^&]+)`).exec(hash)?.[1];
  const list = useMemo(() => {
    const set = get('set') === 'outdoor' ? OUTDOOR : get('set') === 'indoor' ? INDOOR : ITEMS;
    const q = get('q')?.split(',');
    const kinds = Object.keys(set).filter((k) => !q || q.some((x) => k === x || (x.endsWith('*') && k.startsWith(x.slice(0, -1)))));
    const cut = kinds.slice(Number(get('from') ?? 0), Number(get('to') ?? 9999));
    return cut.flatMap((k) => (hash.includes('all') ? (ITEMS[k].colors ?? ['#fff']).map((_, v) => [k, v] as const) : [[k, 0] as const]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash]);

  useEffect(() => {
    let alive = true;
    let i = 0;
    const next = () => {
      if (!alive) return;
      if (i >= list.length) {
        document.body.dataset.sheet = 'done';
        return;
      }
      const batch: Record<string, string> = {};
      for (let n = 0; n < 6 && i < list.length; n++, i++) batch[list[i].join()] = itemThumb(list[i][0], list[i][1], 220);
      setShots((s) => ({ ...s, ...batch }));
      setTimeout(next, 5);
    };
    setTimeout(next, 100);
    return () => {
      alive = false;
    };
  }, [list]);

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'auto', background: '#e6dcf2', color: '#332', font: '11px system-ui', padding: 4, zIndex: 100 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 3 }}>
        {list.map(([k, v]) => {
          const box = new THREE.Box3().setFromObject(factory.make(k, v));
          const s = ITEMS[k].size;
          const real = [Math.max(box.max.x, -box.min.x) * 2, box.max.y, Math.max(box.max.z, -box.min.z) * 2];
          const off = real.some((r, j) => r > s[j] + 0.045 || r < s[j] * 0.72) || box.min.y < -0.35;
          return (
            <div key={k + v} style={{ background: '#fff8', borderRadius: 6, padding: 2, textAlign: 'center' }}>
              {shots[`${k},${v}`] && <img src={shots[`${k},${v}`]} style={{ width: '100%', display: 'block' }} />}
              <b>{k}</b>
              <div style={{ color: off ? '#d00' : '#998', fontSize: 9 }}>
                {s.join('×')} {off && real.map((r) => r.toFixed(2)).join('×')}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
