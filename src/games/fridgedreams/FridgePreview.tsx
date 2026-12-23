/** Animated mini preview for the Fridge Dreams game card: a full fridge and hopping groceries. */
import { useEffect, useState, type CSSProperties } from 'react';
import { useThumbnail } from '../registry';
import { useGame, nextLevelIndex } from '../../core/store';
import { getImage } from '../../core/imageCache';
import { PICS } from '../../core/pics';
import { levelCount } from '../../config/games';

const hops = (level: number) => ((PICS.cards.fridgedreams as readonly (readonly string[])[])[level] ?? []).map((k) => getImage(`good|${k}`)).filter((u) => !!u);

export function FridgePreview() {
  const level = useGame((s) => Math.min(levelCount('fridgedreams') - 1, nextLevelIndex(s, 'fridgedreams')));
  const [ready, setReady] = useState(false);
  // let the hub paint first
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 650);
    return () => clearTimeout(t);
  }, []);
  const url = useThumbnail('fridgedreams', level, ready);
  return (
    <div className="room-preview">
      {url && <img className="fp-fridge" src={url} alt="" draggable={false} />}
      {ready &&
        hops(level).map((g, i) => (
          <img key={g} className="fp-good" src={g} alt="" draggable={false} onError={(e) => e.currentTarget.remove()} style={{ '--x': `${8 + i * 33}%`, '--dx': `${(1 - i) * 26}px`, animationDelay: `${i * 0.5}s` } as CSSProperties} />
        ))}
    </div>
  );
}
