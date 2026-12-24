/** What a cat says when you tap him: a balloon next to his ear, another line every time. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../core/feedback';

export interface Talk {
  line: { id: number; text: string } | null;
  next: () => void;
}
export function useTalk(lines: () => string[]): Talk {
  const [line, setLine] = useState<Talk['line']>(null);
  const n = useRef(0);
  const get = useRef(lines);
  get.current = lines;
  const next = useCallback(() => {
    const all = get.current();
    if (!all.length) return;
    sfx('meow', { gain: 0.5, minGap: 0.3 });
    n.current++;
    setLine({ id: n.current, text: all[(n.current - 1) % all.length] });
  }, []);
  // he starts himself, once he has landed
  useEffect(() => {
    const t = setTimeout(() => {
      const first = get.current()[0];
      if (first && !n.current) setLine({ id: ++n.current, text: first });
    }, 1700);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!line) return;
    const t = setTimeout(() => setLine(null), 3600);
    return () => clearTimeout(t);
  }, [line]);
  return { line, next };
}
export function CatTalk({ talk }: { talk: Talk }) {
  if (!talk.line) return null;
  return (
    <div className="cat-talk" key={talk.line.id} role="status">
      {talk.line.text}
    </div>
  );
}
