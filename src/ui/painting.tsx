/** The big painting of the album on the screen: a loose piece, a page of eight, and all of it in its golden frame. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ART_EDGE, PAINTING, PICTURE_MAP, panelsOf, setOf, type AlbumSet, type Picture, type Volume } from '../config/album';
import { drawAll, drawPage, drawPiece, fitCanvas, loadPanel, panelNow } from './puzzle';

const { across, down, cols, rows, tall } = PAINTING;

/** how many of these pages have their picture; draws again whenever one arrives */
function usePanels(sets: string[]): number {
  const [n, setN] = useState(0);
  const key = sets.join();
  useEffect(() => {
    let alive = true;
    for (const id of key.split(','))
      if (!panelNow(id))
        void loadPanel(id).then((im) => {
          if (alive && im) setN((x) => x + 1);
        });
    return () => {
      alive = false;
    };
  }, [key]);
  return n;
}
/** the width of a box on the screen */
function useWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current!;
    const read = () => setW(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/** room around a piece for its knobs, in pieces */
const M = ART_EDGE;

/** One loose piece, `size` dots high (with its knobs). */
export function PieceArt({ id, size, className, style }: { id: string; size: number; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const p = PICTURE_MAP[id];
  const n = usePanels([setOf(id).id]);
  const s = size / (tall + M * 2);
  const w = s * (1 + M * 2);
  useEffect(() => {
    const c = fitCanvas(ref.current!, w, size, 3);
    drawPiece(c, p, M * s, M * s, s);
  }, [p, s, w, size, n]);
  return <canvas ref={ref} className={`pz-piece ${p.gold ? 'is-gold' : ''} ${className ?? ''}`} style={{ width: w, height: size, ...style }} aria-hidden />;
}

/**
 * One page: its eight places, with the pieces you have.
 * `drop`: this piece is not lying there yet, it falls into its place.
 */
export function PageArt({
  set,
  owned,
  drop,
  onPick,
  tag,
  className,
}: {
  set: AlbumSet;
  owned: readonly string[];
  drop?: string;
  onPick?: (p: Picture) => void;
  tag?: (p: Picture) => React.ReactNode;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const w = useWidth(box);
  const n = usePanels([set.id]);
  const wide = cols + M * 2;
  const high = rows * tall + M * 2;
  const s = w / wide;
  const full = !drop && set.pictures.every((p) => owned.includes(p.id));
  useEffect(() => {
    if (!w) return;
    drawPage(fitCanvas(cv.current!, w, (w * high) / wide), set, owned, M * s, M * s, s, { hide: drop, solid: full });
  }, [set, owned, drop, full, w, s, n, high, wide]);
  const spot = (p: Picture): CSSProperties => ({
    left: `${((M + (p.cell % cols)) / wide) * 100}%`,
    top: `${((M + Math.floor(p.cell / cols) * tall) / high) * 100}%`,
    width: `${100 / wide}%`,
    height: `${(tall / high) * 100}%`,
  });
  const falling = drop ? PICTURE_MAP[drop] : null;
  return (
    <div className={`pz-page ${full ? 'is-full' : ''} ${className ?? ''}`} style={{ aspectRatio: `${wide} / ${high}` }} ref={box}>
      <canvas ref={cv} aria-hidden />
      {full && <i className="pz-gleam" />}
      {onPick &&
        set.pictures.map((p) => (
          <button key={p.id} className="pz-cell" style={spot(p)} onClick={() => onPick(p)} aria-label={owned.includes(p.id) ? p.name : `Missing piece ${p.id}${p.gold ? ', golden' : ''}`}>
            {tag?.(p)}
          </button>
        ))}
      {falling && s > 0 && (
        <span className="pz-drop" style={spot(falling)}>
          <i className="pz-ring" />
          <PieceArt id={falling.id} size={s * (tall + M * 2)} />
        </span>
      )}
    </div>
  );
}

/** where a piece is in the whole painting, in pieces from the top left */
export function placeOf(id: string): [number, number] {
  const { at } = setOf(id);
  const { cell } = PICTURE_MAP[id];
  return [at[0] * cols + (cell % cols), at[1] * rows + Math.floor(cell / cols)];
}

/** The whole painting in its frame. A tap on a part opens that page. `fresh`: these pieces have just landed. */
export function PaintingArt({
  vol,
  owned,
  onPage,
  badge,
  fresh,
}: {
  vol: Volume;
  owned: readonly string[];
  onPage?: (id: string) => void;
  badge?: (s: AlbumSet) => React.ReactNode;
  fresh?: readonly string[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const w = useWidth(box);
  const panels = panelsOf(vol);
  const n = usePanels(panels.map((s) => s.id));
  useEffect(() => {
    if (!w) return;
    // one drawing for everything that arrives in the same moment
    const raf = requestAnimationFrame(() => drawAll(fitCanvas(cv.current!, w, (w * down * tall) / across, w > 600 ? 1.6 : 2.5), vol, owned, 0, 0, w / across));
    return () => cancelAnimationFrame(raf);
  }, [vol, owned, w, n]);
  const done = panels.every((s) => s.pictures.every((p) => owned.includes(p.id)));
  return (
    <div className={`pz-frame ${done ? 'is-done' : ''}`}>
      <div className="pz-all" ref={box} style={{ aspectRatio: `${across} / ${down * tall}` }}>
        <canvas ref={cv} aria-hidden />
        {done && <i className="pz-gleam" />}
        {fresh?.map((id) => {
          const [x, y] = placeOf(id);
          return <i key={id} className={`pz-pop ${PICTURE_MAP[id].gold ? 'is-gold' : ''}`} style={{ left: `${(x / across) * 100}%`, top: `${(y / down) * 100}%`, width: `${100 / across}%`, height: `${100 / down}%` }} />;
        })}
        {onPage &&
          panels.map((s) => (
            <button
              key={s.id}
              className="pz-part"
              style={{ left: `${s.at[0] * 50}%`, top: `${s.at[1] * 25}%` }}
              onClick={() => onPage(s.id)}
              aria-label={`${s.name}, ${s.pictures.filter((p) => owned.includes(p.id)).length} of ${s.pictures.length}`}
            >
              {badge?.(s)}
            </button>
          ))}
      </div>
      {(['a', 'b', 'c', 'd'] as const).map((k) => (
        <svg key={k} className={`pz-corner ${k}`} viewBox="0 0 48 48" aria-hidden>
          <path d="M4 4h40c-3 9-10 9-13 6 2 7-3 12-9 10 3 6 0 12-7 11 2 5 0 11-11 13z" fill="#ffd45c" stroke="#8a4a0c" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M9 9h22M9 9v22" stroke="#fff3b8" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="15.5" cy="15.5" r="4.4" fill="#ff7fb0" stroke="#8a4a0c" strokeWidth="2" />
          <circle cx="14.2" cy="14" r="1.3" fill="#fff" />
        </svg>
      ))}
    </div>
  );
}
