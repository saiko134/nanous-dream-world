/** The gallery in the Locker: everything you finished, framed on the wall. One game at a time, the newest first. */
import { useEffect, useRef, useState } from 'react';
import { useNav } from '../app/nav';
import { GAMES, levelCount, levelId, levelName, type WallId } from '../config/games';
import { sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { ART_COUNT, painted } from '../games/colorsort/special';
import { useThumbnail } from '../games/registry';
import { Btn } from '../ui/components';
import { BrushIcon, HeartIcon, PlayIcon } from '../ui/icons';
import { FrameIcon } from '../ui/lockerIcons';
import { GalleryViewer, isBackdrop } from './Gallery';

const TEXTS: Record<WallId, { tab: string; one: string; many: string; line: string }> = {
  pawgolf: { tab: 'Golf', one: 'course', many: 'courses', line: 'Finish a course and its picture hangs here. You can even use it as your profile background.' },
  dreamrooms: { tab: 'Rooms', one: 'room', many: 'rooms', line: '' },
  fridgedreams: { tab: 'Fridges', one: 'place', many: 'places', line: 'Pack a place to the last gap and it hangs here, lights on.' },
  colorsort: { tab: 'Shelves', one: 'shelf', many: 'shelves', line: 'Sort every tube of a level and the whole shelf shines here.' },
};
const WALLS: WallId[] = ['pawgolf', 'fridgedreams', 'colorsort', 'dreamrooms'];
/** so many frames are put up at a time */
const STEP = 12;

function Frame({ game, index, mine, onOpen }: { game: WallId; index: number; mine: boolean; onOpen: () => void }) {
  const url = useThumbnail(game, index, true);
  return (
    <button className={`lk-frame gal-${game}`} onClick={onOpen} aria-label={levelName(game, index)}>
      <span className="lk-canvas">{url ? <img src={url} alt="" draggable={false} /> : <i className="gal-wait" />}</span>
      <span className="lk-sign">
        <b>{levelName(game, index)}</b>
        <small>Level {index + 1}</small>
      </span>
      {mine && (
        <span className="lk-mine">
          <HeartIcon size={17} />
        </span>
      )}
    </button>
  );
}

export function LockerGallery() {
  const push = useNav((n) => n.push);
  const records = useGame((s) => s.records);
  const profileBg = useGame((s) => s.profileBackground);
  const paintings = useGame((s) => painted(s.flags));
  const doneIn = (g: WallId) => Array.from({ length: levelCount(g) }, (_, i) => i).filter((i) => records[levelId(g, i)]?.completed);
  // (the wall of Dream Rooms is only there for who finished some)
  const ORDER = WALLS.filter((g) => g !== 'dreamrooms' || doneIn(g).length);
  // start with the wall that has something on it
  const [game, setGame] = useState<WallId>(() => ORDER.find((g) => doneIn(g).length) ?? WALLS[0]);
  const [up, setUp] = useState(STEP);
  const [open, setOpen] = useState<number | null>(null);
  const list = doneIn(game).reverse();
  const end = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // more frames as soon as you get near the last one
  const more = up < list.length;
  useEffect(() => {
    if (!more || !end.current) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setUp((n) => n + STEP), { root: scroller.current, rootMargin: '300px' });
    io.observe(end.current);
    return () => io.disconnect();
  }, [more, up, game]);

  const t = TEXTS[game];
  const left = game === 'dreamrooms' ? 0 : levelCount(game) - list.length;
  return (
    <div className="lk-gallery">
      <div className="lk-panel">
        <div className="lk-walls" role="tablist">
          {ORDER.map((g) => {
            const n = doneIn(g).length;
            return (
              <button
                key={g}
                role="tab"
                aria-selected={game === g}
                className={game === g ? 'on' : ''}
                onClick={() => {
                  sfx('tab');
                  setGame(g);
                  setUp(STEP);
                  scroller.current?.scrollTo({ top: 0 });
                }}
              >
                <b>{TEXTS[g].tab}</b>
                <i className="lk-bar">
                  <i style={{ width: g === 'dreamrooms' ? '100%' : `${(n / levelCount(g)) * 100}%` }} />
                </i>
                <small>
                  {g === 'dreamrooms' ? n : `${n}/${levelCount(g)}`}
                </small>
              </button>
            );
          })}
        </div>
        <div className="lk-scroll hidden-scroll" data-scroll ref={scroller} key={game}>
          {game === 'colorsort' && (
            <button className="lk-toart" onClick={() => (sfx('open'), push({ kind: 'paintings' }))}>
              <BrushIcon size={36} />
              <span>
                <b>Dudley&apos;s paintings</b>
                <small>
                  {paintings} of {ART_COUNT} painted
                </small>
              </span>
              <em>VISIT</em>
            </button>
          )}
          {list.length ? (
            <div className="lk-frames">
              {list.slice(0, up).map((i) => (
                <Frame
                  key={i}
                  game={game}
                  index={i}
                  mine={isBackdrop(game) && profileBg === levelId(game, i)}
                  onOpen={() => {
                    sfx('open');
                    setOpen(i);
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="lk-blank">
              <FrameIcon size={74} />
              <p>{t.line}</p>
            </div>
          )}
          <div ref={end} />
          {left > 0 && !more && game !== 'dreamrooms' && (
            <div className="lk-next">
              <span>
                {left} {list.length ? 'more ' : ''}
                {left === 1 ? t.one : t.many} to discover
              </span>
              <Btn variant="gold" size="s" shine icon={<PlayIcon />} sound="open" onClick={() => push({ kind: 'levels', game })}>
                Play {GAMES[game].name}
              </Btn>
            </div>
          )}
        </div>
      </div>
      {open !== null && <GalleryViewer game={game} index={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
