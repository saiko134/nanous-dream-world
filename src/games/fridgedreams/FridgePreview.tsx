/** Animated mini preview for the Fridge Dreams game card: a full fridge and hopping groceries. */
import { useEffect, useState, type CSSProperties } from 'react';
import { useThumbnail } from '../registry';
import { useGame, nextLevelIndex } from '../../core/store';
import { FRIDGE_COUNT, fridgeLevel } from './levels';


export function FridgePreview() {
  const level = useGame((s) => Math.min(FRIDGE_COUNT - 1, nextLevelIndex(s, 'fridgedreams')));
  const [ready, setReady] = useState(false);
  const [goods, setGoods] = useState<string[]>([]);
  // let the hub paint first; the pictures are made a moment later
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 650);
    return () => clearTimeout(t);
  }, []);
  const url = useThumbnail('fridgedreams', level, ready);
  useEffect(() => {
    if (!url) return;
    const things = fridgeLevel(level).things;
    const pick = things.filter((t, i) => things.findIndex((q) => q.good === t.good) === i).slice(0, 3);
    let alive = true;
    // the 3D models are only loaded once the hub stands
    void import('./thumbs').then(({ goodThumb }) => {
      if (alive) setGoods(pick.map((p) => goodThumb(p.good, p.v, 96)));
    });
    return () => {
      alive = false;
    };
  }, [url, level]);
  return (
    <div className="room-preview">
      {url && <img className="fp-fridge" src={url} alt="" draggable={false} />}
      {goods.map((g, i) => (
        <img key={g} className="fp-good" src={g} alt="" draggable={false} style={{ '--x': `${8 + i * 33}%`, '--dx': `${(1 - i) * 26}px`, animationDelay: `${i * 0.5}s` } as CSSProperties} />
      ))}
    </div>
  );
}
