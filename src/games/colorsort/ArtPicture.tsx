/** One of the paintings of Color Sort as a picture: finished, or the pencil sketch that waits for its colours. */
import { useEffect, useRef } from 'react';
import '../../styles/paint.css';
import { addJob } from '../../core/idle';
import { PH, PW, paint } from './paintArt';
import { PAINTINGS } from './paintings';

export function ArtPicture({ n, done, now, className }: { n: number; done: boolean; /** do not wait for a quiet moment */ now?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    const draw = () => {
      const cv = ref.current;
      if (!cv) return;
      cv.width = Math.round((cv.clientWidth || 160) * Math.min(2.5, window.devicePixelRatio || 1));
      cv.height = Math.round((cv.width * PH) / PW);
      paint(cv.getContext('2d')!, PAINTINGS[n], cv.width, done ? 'all' : new Set());
    };
    if (now) draw();
    else addJob(draw, () => alive);
    return () => {
      alive = false;
    };
  }, [n, done, now]);
  return <canvas ref={ref} className={`art-pic ${className ?? ''}`} role="img" aria-label={done ? PAINTINGS[n].name : 'A painting that is not finished yet'} />;
}
