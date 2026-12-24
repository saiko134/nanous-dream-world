/** Dudley's gallery: a room for every world of Color Sort with paintings, four frames in each. */
import { useEffect, useRef, useState } from 'react';
import '../styles/paint.css';
import { useNav, usePlayerLook } from '../app/nav';
import { isLevelUnlocked, useGame } from '../core/store';
import { GAMES } from '../config/games';
import { ART_AT, ART_COUNT, ART_FROM, ART_WORLDS, ROOM_COINS, artFlag, levelOfArt, painted, roomFlag } from '../games/colorsort/special';
import { ArtPicture } from '../games/colorsort/ArtPicture';
import { PAINTINGS } from '../games/colorsort/paintings';
import { LevelSheet } from './LevelMap';
import { Btn, CatAvatar, Modal, burstAt, coinShower } from '../ui/components';
import { BackIcon, BrushIcon, CheckIcon, CoinIcon, LockIcon } from '../ui/icons';
import { haptic, sfx } from '../core/feedback';

export default function PaintingsScreen({ focus }: { focus?: number }) {
  const pop = useNav((s) => s.pop);
  const records = useGame((s) => s.records);
  const flags = useGame((s) => s.flags);
  const setFlag = useGame((s) => s.setFlag);
  const grantCoins = useGame((s) => s.grantCoins);
  const look = usePlayerLook();
  const [view, setView] = useState<number | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const done = (n: number) => !!flags[artFlag(n)];
  const all = Array.from({ length: ART_COUNT }, (_, n) => n);
  const count = painted(flags);
  // the next one to paint
  const next = all.find((n) => !done(n));
  const open = next !== undefined && isLevelUnlocked({ records }, 'colorsort', levelOfArt(next));
  useEffect(() => {
    const n = focus ?? next;
    if (n !== undefined && n >= ART_AT.length) scroller.current?.querySelector(`[data-art="${n}"]`)?.scrollIntoView({ block: 'center' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const collect = (room: number, el: HTMLElement) => {
    if (useGame.getState().flags[roomFlag(room)]) return;
    setFlag(roomFlag(room));
    grantCoins(ROOM_COINS);
    sfx('coin');
    haptic('success');
    burstAt(el, 18, 110);
    coinShower(el, 14);
  };

  return (
    <div className="full-screen pg-screen">
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">Dudley&apos;s Gallery</h1>
        <span className="chip pg-count" aria-label={`${count} of ${ART_COUNT} paintings`}>
          <BrushIcon size={20} /> {count}/{ART_COUNT}
        </span>
      </header>
      <div className="pg-scroll hidden-scroll" ref={scroller}>
        <div className="pg-intro">
          <CatAvatar look={look} kind="full" size={104} ring={false} />
          <p>
            {count === ART_COUNT
              ? 'Every frame is full. We are real artists now!'
              : !count && !open
                ? `So many empty frames! The first one waits in level ${levelOfArt(0) + 1} of Color Sort.`
                : open
                  ? `“${PAINTINGS[next!].name}” is ready for us in level ${levelOfArt(next!) + 1}. Bring your brush!`
                  : `What will we paint next? Level ${levelOfArt(next!) + 1} knows.`}
          </p>
        </div>
        {Array.from({ length: ART_WORLDS }, (_, room) => {
          const world = GAMES.colorsort.worlds[room + ART_FROM];
          const mine = ART_AT.map((_, k) => room * ART_AT.length + k);
          const made = mine.filter(done).length;
          const paid = !!flags[roomFlag(room)];
          return (
            <section key={room} className={`pg-room ${made === mine.length ? 'is-full' : ''}`} style={{ ['--w1' as string]: world.colors[0], ['--w2' as string]: world.colors[1] }}>
              <h2>
                <small>Room {room + 1}</small>
                {world.name}
              </h2>
              <div className="pg-wall">
                {mine.map((n) => {
                  const has = done(n);
                  const lvl = levelOfArt(n);
                  const free = isLevelUnlocked({ records }, 'colorsort', lvl);
                  return (
                    <button
                      key={n}
                      data-art={n}
                      className={`pg-item ${has ? 'is-done' : free ? 'is-open' : 'is-locked'}`}
                      aria-label={has ? PAINTINGS[n].name : `Level ${lvl + 1}`}
                      onClick={() => {
                        sfx('open');
                        if (has) setView(n);
                        else setLevel(lvl);
                      }}
                    >
                      <span className="pg-gold">
                        <ArtPicture n={n} done={has} />
                        {!has && (
                          <span className="pg-tag">
                            {free ? <BrushIcon size={18} /> : <LockIcon size={16} />} Level {lvl + 1}
                          </span>
                        )}
                      </span>
                      <span className="pg-plate">
                        <b>{has ? PAINTINGS[n].name : '? ? ?'}</b>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="pg-prize">
                {paid ? (
                  <span className="pg-paid">
                    <CheckIcon /> This room is complete
                  </span>
                ) : made === mine.length ? (
                  <button className="btn btn-gold btn-shine pg-collect" onClick={(e) => collect(room, e.currentTarget)}>
                    <CoinIcon /> COLLECT {ROOM_COINS}
                  </button>
                ) : (
                  <span>
                    <span className="pg-dots">
                      {mine.map((n, k) => (
                        <i key={n} className={k < made ? 'on' : ''} />
                      ))}
                    </span>
                    Fill the room for <CoinIcon size={18} /> <b>{ROOM_COINS}</b>
                  </span>
                )}
              </div>
            </section>
          );
        })}
      </div>
      {view !== null && (
        <Modal title={PAINTINGS[view].name} onClose={() => setView(null)} className="pg-viewer">
          <div className="pg-gold">
            <ArtPicture n={view} done now />
          </div>
          <p className="gv-meta">
            {GAMES.colorsort.worlds[Math.floor(view / ART_AT.length) + ART_FROM].name} · Level {levelOfArt(view) + 1}
          </p>
          <Btn
            variant="rose"
            block
            icon={<BrushIcon />}
            onClick={() => {
              setLevel(levelOfArt(view));
              setView(null);
            }}
          >
            Paint it again
          </Btn>
        </Modal>
      )}
      {level !== null && <LevelSheet game="colorsort" index={level} onClose={() => setLevel(null)} />}
    </div>
  );
}
