/** Level overview per game: worlds of 25 levels, with trophies and challenges. */
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import { useGame, isLevelUnlocked, nextLevelIndex, loadResume } from '../core/store';
import { GAMES, PER_WORLD, difficultyOf, levelId, levelName, worldIndex, worldOf, type LevelGameId } from '../config/games';
import { CHALLENGES, TROPHIES_MAX_PER_LEVEL } from '../config/rewards';
import { prepareLevelInfo, useLevelInfo } from '../games/registry';
import { Btn, CatAvatar, Modal } from '../ui/components';
import { BackIcon, LockIcon, TrophyIcon, CheckIcon, ClockIcon, PlayIcon, CrownIcon, BrushIcon } from '../ui/icons';
import { GameLogo, SkyBackdrop } from '../ui/Logo';
import { GAME_LOOK } from '../ui/gameLook';
import { formatTime } from '../core/util';
import { sfx } from '../core/feedback';
import { useThumbnail } from '../games/registry';
import { artFlag, artOf, roomsReady } from '../games/colorsort/special';

const ArtPicture = lazy(() => import('../games/colorsort/ArtPicture').then((m) => ({ default: m.ArtPicture })));

// node geometry (keep in step with .lm-path / .lm-node in screens.css)
const NODE_TOP = 10; // .lm-path padding-top
const NODE_H = 70; // 58px disc + 2 × 6px padding
const NODE_STEP = NODE_H + 10; // + .lm-path gap
const DISC_X = 39; // node padding-left + half the disc
/** a gentle winding path down each world (left margin in %) */
const nodeX = (k: number) => 4 + 26 * (0.5 - 0.5 * Math.cos((k * Math.PI) / 2.5));

/** Long level names break once, at the space nearest the middle, so the name pill hugs two tidy lines. */
function twoLines(name: string) {
  if (name.length <= 15) return name;
  const mid = name.length / 2;
  let cut = -1;
  for (let i = 0; i < name.length; i++) if (name[i] === ' ' && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  if (cut < 0) return name;
  return (
    <>
      {name.slice(0, cut)}
      <br />
      {name.slice(cut + 1)}
    </>
  );
}

export function LevelMapScreen({ game, focus }: { game: LevelGameId; focus?: number }) {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const records = useGame((s) => s.records);
  const flags = useGame((s) => s.flags);
  const next = useGame((s) => nextLevelIndex(s, game));
  const look = usePlayerLook();
  const [open, setOpen] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const meta = GAMES[game];
  // the world you are playing is open; the others fold away until tapped
  const [shown, setShown] = useState<Set<number>>(() => new Set([worldIndex(focus ?? next)]));
  const toggle = (w: number) => {
    sfx('tap');
    setShown((s) => {
      const n = new Set(s);
      if (n.has(w)) n.delete(w);
      else n.add(w);
      return n;
    });
  };

  useEffect(() => {
    void prepareLevelInfo(game).catch(() => undefined);
    const el = scroller.current?.querySelector(`[data-level="${focus ?? next}"]`) as HTMLElement | null;
    el?.scrollIntoView({ block: 'center' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`full-screen lm-screen lm-${game}`}>
      <SkyBackdrop />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <div className="lm-logo">
          <GameLogo game={game} width={150} />
        </div>
        {game === 'colorsort' ? (
          <span className="lm-gallery">
            <Btn round variant="rose" icon={<BrushIcon />} sound="open" onClick={() => push({ kind: 'paintings' })} ariaLabel="Dudley's gallery" />
            {roomsReady(flags).length > 0 && <i />}
          </span>
        ) : (
          <span style={{ width: 46 }} />
        )}
      </header>
      <div className="lm-scroll hidden-scroll" ref={scroller}>
        {meta.worlds.map((w) => {
          const first = w.index * PER_WORLD;
          const done = w.levels.filter((_, k) => records[levelId(game, first + k)]?.completed).length;
          const isOpen = shown.has(w.index);
          const reachable = isLevelUnlocked({ records }, game, first);
          return (
            <section key={w.index} className={`lm-world ${isOpen ? 'is-open' : ''}`} style={{ ['--w1' as any]: w.colors[0], ['--w2' as any]: w.colors[1] }}>
              <button className="lm-world-head" onClick={() => toggle(w.index)} aria-expanded={isOpen}>
                <span className="lm-world-num">World {w.index + 1}</span>
                <b className="t-stroke-s">{w.name}</b>
                <span className="lm-diff">{difficultyOf(first, game)}</span>
                <span className={`lm-chev ${isOpen ? 'up' : ''}`} aria-hidden />
              </button>
              <div className="lm-progress" aria-label={`${done} of ${w.levels.length} finished`}>
                <span className="lm-bar">
                  <i style={{ width: `${(done / w.levels.length) * 100}%` }} />
                </span>
                <b>
                  {reachable ? '' : <LockIcon />}
                  {done}/{w.levels.length}
                </b>
              </div>
              {isOpen && (
                <div className="lm-path">
                  {/* a dotted trail winds behind the levels; walked parts turn gold */}
                  <svg className="lm-trail" style={{ left: DISC_X }} height={NODE_TOP + w.levels.length * NODE_STEP} aria-hidden>
                    {w.levels.slice(0, -1).map((_, k) => {
                      const y = NODE_TOP + k * NODE_STEP + NODE_H / 2;
                      const walked = !!records[levelId(game, first + k)]?.completed;
                      return <line key={k} className={walked ? 'on' : ''} x1={`${nodeX(k).toFixed(2)}%`} y1={y} x2={`${nodeX(k + 1).toFixed(2)}%`} y2={y + NODE_STEP} />;
                    })}
                  </svg>
                  {w.levels.map((_, k) => {
                    const i = first + k;
                    const rec = records[levelId(game, i)];
                    const unlocked = isLevelUnlocked({ records }, game, i);
                    return (
                      <button
                        key={i}
                        data-level={i}
                        style={{ marginLeft: `${nodeX(k).toFixed(1)}%` }}
                        className={`lm-node ${rec?.completed ? 'is-done' : ''} ${unlocked ? '' : 'is-locked'} ${i === next ? 'is-next' : ''} ${k === w.levels.length - 1 ? 'is-last' : ''}`}
                        onClick={() => {
                          sfx(unlocked ? 'open' : 'error');
                          setOpen(i);
                        }}
                      >
                        <span className="lm-disc">{unlocked ? i + 1 : <LockIcon />}</span>
                        {/* each world ends on a crowned level */}
                        {k === w.levels.length - 1 && (
                          <span className="lm-crown" aria-hidden>
                            <CrownIcon size={26} />
                          </span>
                        )}
                        {/* here a painting is waiting */}
                        {game === 'colorsort' && artOf(i) >= 0 && k !== w.levels.length - 1 && (
                          <span className="lm-crown lm-brush" aria-hidden>
                            <BrushIcon size={24} />
                          </span>
                        )}
                        {/* "you are here": the player's cat waits on the next level */}
                        {i === next && unlocked && (
                          <span className="lm-you" aria-hidden>
                            <CatAvatar look={look} size={36} />
                          </span>
                        )}
                        <span className="lm-marks">
                          <i className={rec?.completed ? 'on' : ''} />
                          <i className={rec?.challenges[0] ? 'on' : ''} />
                          <i className={rec?.challenges[1] ? 'on' : ''} />
                        </span>
                        <span className="lm-name">{twoLines(levelName(game, i))}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
      {open !== null && <LevelSheet game={game} index={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function LevelSheet({ game, index, onClose }: { game: LevelGameId; index: number; onClose: () => void }) {
  const rec = useGame((s) => s.records[levelId(game, index)]);
  const unlocked = useGame((s) => isLevelUnlocked(s, game, index));
  const startGame = useNav((s) => s.startGame);
  const closeAll = useNav((s) => s.closeAll);
  const info = useLevelInfo(game, index);
  const ch = CHALLENGES[game];
  const resume = loadResume(game, index);
  // the goal of a colour level is no spoiler; a finished room or fridge is
  const art = game === 'colorsort' ? artOf(index) : -1;
  const painted = useGame((s) => !!s.flags[artFlag(art)]);
  const thumb = useThumbnail(game, index, art < 0 && (game === 'colorsort' || !!rec?.completed));

  const play = () => {
    onClose();
    closeAll();
    startGame(game, index);
  };

  return (
    <Modal title={levelName(game, index)} onClose={onClose} className="level-sheet">
      <div className={`ls-hero ls-${game}`}>
        {art >= 0 ? (
          <Suspense fallback={null}>
            <ArtPicture n={art} done={painted} now className="ls-art" />
          </Suspense>
        ) : thumb ? (
          <img src={thumb} alt="" />
        ) : (
          <span className="ls-num">{index + 1}</span>
        )}
        {(thumb || art >= 0) && <span className="ls-lvl">Level {index + 1}</span>}
        <span className="ls-diff">{difficultyOf(index, game)}</span>
      </div>
      <p className="ls-meta">
        {worldOf(game, index).name}
        {info && ` · ${info.pieces} ${info.unit}`}
        {info?.detail && ` · ${info.detail}`}
      </p>

      <div className="ls-goals">
        <div className={`ls-goal ${rec?.completed ? 'on' : ''}`}>
          <span className="ls-check">{rec?.completed ? <CheckIcon /> : null}</span>
          <span>Complete the level</span>
          <b>+30</b>
        </div>
        {ch.map((c, k) => (
          <div key={c.id} className={`ls-goal ${rec?.challenges[k] ? 'on' : ''}`}>
            <span className="ls-check">{rec?.challenges[k] ? <CheckIcon /> : null}</span>
            <span>
              {c.label}
              {c.id === 'moves' && info?.parMoves ? ` (${info.parMoves})` : ''}
              {c.id === 'streak' && info?.streak ? ` (${info.streak} without a miss)` : ''}
              {c.id === 'quick' && info?.parTimeMs ? ` (${formatTime(info.parTimeMs)})` : ''}
              {c.id === 'steady' && info?.parRepacks !== undefined ? ` (${info.parRepacks} at most)` : ''}
            </span>
            <b>+5</b>
          </div>
        ))}
      </div>
      <div className="ls-best">
        <span>
          <TrophyIcon /> {rec?.trophies ?? 0}/{TROPHIES_MAX_PER_LEVEL}
        </span>
        {rec?.bestTimeMs ? (
          <span>
            <ClockIcon /> {formatTime(rec.bestTimeMs)}
          </span>
        ) : null}
        {rec?.bestMoves ? <span>{rec.bestMoves} moves</span> : null}
      </div>
      {unlocked ? (
        <div className="ls-actions">
          <Btn variant={GAME_LOOK[game].btn} size="l" shine icon={<PlayIcon />} sound="select" onClick={play}>
            {resume ? 'CONTINUE' : rec?.completed ? 'REPLAY' : 'PLAY'}
          </Btn>
        </div>
      ) : (
        <p className="ls-locked">
          <LockIcon /> Finish “{levelName(game, index - 1)}” to unlock.
        </p>
      )}
    </Modal>
  );
}
